import "@nobush/server-only";

import { getClient } from "@/lib/redis/get-client";
import type { Metadata } from "@/lib/types";
import { Journal, type CreatedAtLocal } from "../journal.types";
import { getJournalKey } from "./get-journal.model";

// A form can outlive a Shortcut upload. Check the source revision and destination
// before writing so stale saves/moves cannot discard newly attached audio.
const compareAndWrite = `
if ARGV[1] == "" then
  if redis.call("EXISTS", KEYS[1]) == 1 then return 0 end
else
  local updated = redis.call("HGET", KEYS[1], "updatedAtIso")
  if redis.call("HGET", KEYS[1], "id") ~= ARGV[1] or
     (updated ~= ARGV[2] and updated ~= cjson.encode(ARGV[2])) then return 0 end
end
if KEYS[2] and redis.call("EXISTS", KEYS[2]) == 1 then return 0 end
if ARGV[3] == "" then
  redis.call("DEL", KEYS[1])
  return 1
end
local target = KEYS[2] or KEYS[1]
local data = cjson.decode(ARGV[3])
for field, value in pairs(data) do redis.call("HSET", target, field, value) end
if data["analysis"] == nil then redis.call("HDEL", target, "analysis") end
if KEYS[2] then redis.call("DEL", KEYS[1]) end
return 1
`;

export async function writeJournal({
  journal,
  prior,
  originalDate = journal.createdAtLocal,
  getClientFn = getClient,
}: {
  journal: Journal;
  prior?: Metadata;
  originalDate?: CreatedAtLocal;
  getClientFn?: typeof getClient;
}): Promise<boolean> {
  const source = getJournalKey({ user: journal.user, createdAtLocal: originalDate });
  const target = getJournalKey({ user: journal.user, createdAtLocal: journal.createdAtLocal });
  const fields = Object.fromEntries(Object.entries(Journal.encode(journal) as Record<string, unknown>)
    .filter(([, value]) => value != null)
    .map(([key, value]) => [key, typeof value === "string" ? value : JSON.stringify(value)]));
  const redis = getClientFn({}).unsafeCoerce();
  return await redis.eval(
    compareAndWrite,
    source === target ? [source] : [source, target],
    [prior?.id ?? "", prior?.updatedAtIso.toISOString() ?? "", JSON.stringify(fields)],
  ) === 1;
}

export async function deleteCurrentJournal({ journal }: { journal: Journal }): Promise<boolean> {
  const key = getJournalKey({ user: journal.user, createdAtLocal: journal.createdAtLocal });
  const redis = getClient({}).unsafeCoerce();
  return await redis.eval(compareAndWrite, [key], [journal.id, journal.updatedAtIso.toISOString(), ""]) === 1;
}
