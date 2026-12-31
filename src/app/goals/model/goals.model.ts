import "@nobush/server-only";
import { getClient } from "@/lib/redis/get-client";
import type { User } from "@/lib/types";
import { Goal } from "../goals.types";
import { GoalId } from "../lib/goal-id";
import { JournalCheckIn, type CreatedAtLocal } from "@/app/journals/journal.types";
import { getTrackedActivities } from "@/app/journals/lib/journal-check-in";
import { getJournalKey } from "@/app/journals/model/get-journal.model";
import { addDays, type GoalDay } from "../lib/goal-progress";

const goalKey = (user: User) => `user#${user.username}#goals-v1`;
const decodeRaw = (raw: unknown) => Goal.decode(typeof raw === "string" ? JSON.parse(raw) : raw).unsafeCoerce();

export async function loadGoals(user: User): Promise<Goal[]> {
  const redis = getClient({}).unsafeCoerce();
  const rows = await redis.hgetall<Record<string, unknown>>(goalKey(user));
  return Object.entries(rows ?? {}).map(([id, raw]) => {
    const goal = decodeRaw(raw);
    if (goal.id !== id) throw new Error("Goal identifier mismatch");
    return goal;
  }).sort((a, b) => a.title.localeCompare(b.title));
}

export async function loadGoal(user: User, id: string): Promise<Goal | null> {
  const redis = getClient({}).unsafeCoerce();
  const raw = await redis.hget(goalKey(user), GoalId.decode(id).unsafeCoerce());
  if (raw == null) return null;
  const goal = decodeRaw(raw);
  if (goal.id !== id) throw new Error("Goal identifier mismatch");
  return goal;
}

const compareAndWrite = `
local existing = redis.call("HGET", KEYS[1], ARGV[1])
if ARGV[2] == "" then
  if existing then return 0 end
else
  if not existing or cjson.decode(existing).revision ~= ARGV[2] then return 0 end
end
redis.call("HSET", KEYS[1], ARGV[1], ARGV[3])
return 1
`;

export async function saveGoal(user: User, goal: Goal, priorRevision?: string): Promise<boolean> {
  const redis = getClient({}).unsafeCoerce();
  const validated = Goal.decode(goal).unsafeCoerce();
  return await redis.eval(compareAndWrite, [goalKey(user)], [validated.id, priorRevision ?? "", JSON.stringify(Goal.encode(validated))]) === 1;
}

// Bounded projection: fetch only checkIn, never journal text/audio, for the
// recent 65 days covering four completed weeks and two calendar months.
export async function loadGoalDays(user: User, utcToday: CreatedAtLocal): Promise<Record<string, GoalDay>> {
  const redis = getClient({}).unsafeCoerce();
  const dates = Array.from({ length: 66 }, (_, index) => addDays(utcToday, index - 64));
  const pipeline = redis.pipeline();
  for (const date of dates) pipeline.hget(getJournalKey({ user, createdAtLocal: date }), "checkIn");
  const values = await pipeline.exec();
  return Object.fromEntries(dates.flatMap((date, index) => {
    const raw = values[index];
    if (raw == null) return [];
    const checkIn = JournalCheckIn.decode(typeof raw === "string" ? JSON.parse(raw) : raw).unsafeCoerce();
    return [[date, { ids: checkIn.goalActionIds ?? [], activities: getTrackedActivities({ checkIn }).map((a) => a.key) }]];
  }));
}
