"use server";

import { revalidatePath } from "next/cache";
import { array } from "purify-ts/Codec";
import { validateUserLoggedIn } from "@/lib/auth/validate-user-logged-in";
import { getClient } from "@/lib/redis/get-client";
import { metadata } from "@/lib/redis/metadata.factory";
import { Metadata, UUID } from "@/lib/types";
import { getJournalKey } from "../model/get-journal.model";
import { getJournalCheckInFromFormData } from "../lib/journal-check-in";
import { getJournalAiAnalysis } from "../lib/get-journal-ai-analysis.lib";
import { upsertJournalEmbedding } from "../lib/upsert-journal-embedding.lib";
import { CreatedAtLocal, Journal, JournalAsset } from "../journal.types";

// Commit the queue ID and journal together, so lost responses can be retried
// without writing twice. Never overwrite a journal edited after it was queued.
const save = `
if redis.call("HGET", KEYS[1], "queuedJournalSaveId") == ARGV[1] then return "already-saved" end
if ARGV[2] == "" then
  if redis.call("EXISTS", KEYS[1]) == 1 then return "conflict" end
else
  if redis.call("HGET", KEYS[1], "id") ~= ARGV[2] or
     redis.call("HGET", KEYS[1], "updatedAtIso") ~= ARGV[3] then return "conflict" end
end
local fields = cjson.decode(ARGV[4])
for key, value in pairs(fields) do redis.call("HSET", KEYS[1], key, value) end
redis.call("HSET", KEYS[1], "queuedJournalSaveId", ARGV[1])
return "saved"
`;

export async function saveQueuedJournalAction({ username, id, form }: {
  username: string;
  id: string;
  form: FormData;
}): Promise<"saved" | "conflict" | "invalid" | "sign-in" | "error"> {
  try {
    const user = (await validateUserLoggedIn({ variant: "server-action" }).run()).unsafeCoerce();
    if (user.username !== username) return "sign-in";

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
    const analysis = await getJournalAiAnalysis({ content });
    const journal = Journal.decode({
      ...(prior ?? { ...metadata(user), id: UUID.decode(id).unsafeCoerce() }),
      user,
      updatedAtIso: new Date(),
      schemaVersion: 2,
      createdAtLocal: date,
      entry: { content, transcriptionRaw, assets },
      checkIn,
      analysis,
    }).unsafeCoerce();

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
    if (result !== "saved" && result !== "already-saved") return "error";
    if (result === "saved") await upsertJournalEmbedding({ journal });
    revalidatePath("/journals");
    revalidatePath(`/journals/${date}`);
    revalidatePath(`/journals/${date}/edit`);
    return "saved";
  } catch {
    return "error";
  }
}
