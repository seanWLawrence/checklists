import { Codec, GetType, array, boolean, optional, string } from "purify-ts/Codec";
import { Left, Right } from "purify-ts/Either";
import { CreatedAtLocal } from "@/app/journals/journal.types";
import { GoalId } from "./lib/goal-id";

const GoalTitle = Codec.custom<string>({
  decode: (value) => typeof value === "string" && value.trim().length > 0 && value.trim().length <= 120 ? Right(value.trim()) : Left("Enter a name of up to 120 characters"),
  encode: (value) => value,
});
const GoalDescription = Codec.custom<string>({
  decode: (value) => typeof value === "string" && value.length <= 1000 ? Right(value.trim()) : Left("Description is too long"),
  encode: (value) => value,
});
const Measurement = Codec.custom<number>({
  decode: (value) => typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= 1e12 ? Right(value) : Left("Enter a valid measurement"),
  encode: (value) => value,
});
const Period = Codec.custom<"week" | "month">({
  decode: (value) => value === "week" || value === "month" ? Right(value) : Left("Invalid tracking period"),
  encode: (value) => value,
});
const Days = Codec.custom<number>({
  decode: (value) => typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 31 ? Right(value) : Left("Enter a valid number of days"),
  encode: (value) => value,
});

const ActionBase = Codec.interface({ id: GoalId, label: GoalTitle, period: Period, targetDays: Days, startDate: CreatedAtLocal, archived: boolean, source: optional(string) });
export type GoalAction = GetType<typeof ActionBase>;
const Target = Codec.interface({ baseline: Measurement, value: Measurement, unit: GoalTitle });
const GoalBase = Codec.interface({
  id: GoalId,
  revision: GoalId,
  title: GoalTitle,
  description: optional(GoalDescription),
  startDate: CreatedAtLocal,
  targetDate: CreatedAtLocal,
  archived: boolean,
  actions: array(ActionBase),
  target: optional(Target),
  measurements: array(Codec.interface({ date: CreatedAtLocal, value: Measurement })),
});
export type Goal = GetType<typeof GoalBase>;
export const Goal = Codec.custom<Goal>({
  decode: (value) => GoalBase.decode(value).chain((goal) => {
    if (goal.targetDate < goal.startDate || goal.actions.length > 100 || goal.measurements.length > 3660 ||
        new Set(goal.actions.map((action) => action.id)).size !== goal.actions.length ||
        new Set(goal.measurements.map((measurement) => measurement.date)).size !== goal.measurements.length ||
        goal.actions.some((action) => action.targetDays > (action.period === "week" ? 7 : 31))) return Left("Invalid goal configuration");
    return Right(goal);
  }),
  encode: GoalBase.encode,
});
