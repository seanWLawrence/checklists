"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { array } from "purify-ts/Codec";
import { validateUserLoggedIn } from "@/lib/auth/validate-user-logged-in";
import { getClient } from "@/lib/redis/get-client";
import { logger } from "@/lib/logger";
import { metadataToDatabaseDto } from "@/lib/codec/metadata-to-database-dto";
import { metadata } from "@/lib/redis/metadata.factory";
import { Metadata, UUID } from "@/lib/types";
import { getJournalKey } from "../model/get-journal.model";
import { getJournalCheckInFromFormData } from "../lib/journal-check-in";
import { preserveGoalCheckIns } from "../lib/preserve-goal-check-ins";
import { getJournalAiAnalysis } from "../lib/get-journal-ai-analysis.lib";
import { upsertJournalEmbedding } from "../lib/upsert-journal-embedding.lib";
import { CreatedAtLocal, Journal, JournalAsset } from "../journal.types";

// Commit the queue ID and journal together, so lost responses can be retried
// without writing twice. Never overwrite a journal edited after it was queued.
const save = `
${preserveGoalCheckIns}
if redis.call("HGET", KEYS[1], "queuedJournalSaveId") == ARGV[1] then return "already-saved" end
if ARGV[2] == "" then
  if redis.call("EXISTS", KEYS[1]) == 1 then return "conflict" end
else
  local savedUpdatedAt = redis.call("HGET", KEYS[1], "updatedAtIso")
  if redis.call("HGET", KEYS[1], "id") ~= ARGV[2] or
     (savedUpdatedAt ~= ARGV[3] and savedUpdatedAt ~= cjson.encode(ARGV[3])) then return "conflict" end
end
local fields = cjson.decode(ARGV[4])
preserveGoalCheckIns(KEYS[1], fields)
for key, value in pairs(fields) do redis.call("HSET", KEYS[1], key, value) end
redis.call("HSET", KEYS[1], "queuedJournalSaveId", ARGV[1])
return "saved"
`;

export async function saveQueuedJournalAction({ username, id, form }: {
  username: string;
  id: string;
  form: FormData;
}): Promise<"saved" | "conflict" | "invalid" | "sign-in" | "error"> {
  const login = await validateUserLoggedIn({ variant: "server-action" }).run();
  if (login.isLeft()) return "sign-in";
  const user = login.unsafeCoerce();
  if (user.username !== username) return "sign-in";

  let stage: "validate" | "analyze" | "persist" = "validate";
  try {
    const queueId = UUID.decode(id).unsafeCoerce();
    const originalDate = form.get("existingCreatedAtLocal");
    const date = CreatedAtLocal.decode(form.get("createdAtLocal")).unsafeCoerce();
    if (originalDate !== null && originalDate !== date) return "invalid";

    const prior = originalDate === null
      ? null
      : Metadata.decode(JSON.parse(String(form.get("metadata")))).unsafeCoerce();

    if (prior && prior.user.username !== user.username) return "invalid";

    const content = String(form.get("content") ?? "");
    const transcriptionRaw = String(form.get("transcriptionRaw") ?? "");
    const assets = array(JournalAsset).decode(JSON.parse(String(form.get("assets")))).unsafeCoerce();
    const checkIn = getJournalCheckInFromFormData({ formData: form }).unsafeCoerce();
    const now = new Date(Math.max(Date.now(), (prior?.updatedAtIso.getTime() ?? 0) + 1));
    // Metadata's decoder expects ISO strings, including for existing entries.
    const dates = prior
      ? metadataToDatabaseDto({ ...prior, updatedAtIso: now })
      : { ...metadata(user), id: queueId, updatedAtIso: now.toISOString() };
    const draft = Journal.decode({
      ...dates,
      user,
      schemaVersion: 2,
      createdAtLocal: date,
      entry: { content, transcriptionRaw, assets },
      checkIn,
    }).unsafeCoerce();

    stage = "analyze";
    const analysis = await getJournalAiAnalysis({ content });
    const journal = { ...draft, analysis };
    stage = "persist";
    const encoded = Journal.encode(journal) as Record<string, unknown>;
    const hash = Object.fromEntries(Object.entries(encoded)
      .filter(([, value]) => value != null)
      .map(([key, value]) => [key, typeof value === "string" ? value : JSON.stringify(value)]));

    const redis = getClient({}).unsafeCoerce();
    const result = await redis.eval(
      save,
      [getJournalKey({ user, createdAtLocal: date })],
      [id, prior?.id ?? "", prior?.updatedAtIso.toISOString() ?? "", JSON.stringify(hash)],
    );
    if (result === "conflict") return "conflict";
    if (result !== "saved" && result !== "already-saved") {
      logger.error("Unexpected response while persisting a queued journal");
      return "error";
    }
    // Once Redis commits, an indexing or cache error must not report a failed save.
    try {
      if (result === "saved") {
        after(async () => { await upsertJournalEmbedding({ journal }); });
      }
      revalidatePath("/journals");
      revalidatePath("/goals");
      revalidatePath(`/journals/${date}`);
      revalidatePath(`/journals/${date}/edit`);
    } catch {
      logger.warn("Queued journal committed, but a follow-up could not be scheduled");
    }
    return "saved";
  } catch {
    logger.warn("Queued journal save did not complete", { stage });
    return stage === "validate" ? "invalid" : "error";
  }
}
