import { describe, expect, it } from "vitest";
import { Goal, type GoalAction } from "../goals.types";
import { actionProgress, addDays, outcomeProgress, type GoalDay } from "./goal-progress";
import type { CreatedAtLocal } from "@/app/journals/journal.types";

const id = "2b2a9e99-90f2-4af1-9b19-6b323392656d";
const action: GoalAction = { id: "7f34b405-db22-416d-a867-a723bc246bac", label: "Practice", startDate: "2027-01-01", period: "week", targetDays: 4, archived: false, source: undefined };
const goal = Goal.decode({ id, revision: id, title: "Test goal", startDate: "2027-01-01", targetDate: "2027-12-31", archived: false, actions: [action], measurements: [], target: { unit: "lb", baseline: 100, value: 0 } }).unsafeCoerce();
const day = { ids: [action.id], activities: [] };

describe("goal consistency", () => {
  it("caps extra days in one week so they cannot mask missed weeks", () => {
    const days: Record<string, GoalDay> = {};
    for (let i = 0; i < 7; i++) days[addDays("2027-02-01", i)] = day;
    for (let i = 0; i < 2; i++) days[addDays("2027-02-08", i)] = day;
    for (let i = 0; i < 4; i++) days[addDays("2027-02-15", i)] = day;
    days["2027-03-01"] = day;
    const result = actionProgress({ goal, action, days, today: "2027-03-01" });
    expect(result.count).toBe(1);
    expect(result.consistency).toBe(63);
    expect(result.periods).toBe(4);
    expect(result.heatmap).toHaveLength(28);
  });
  it("does not penalize before a goal or action starts or while a week is incomplete", () => {
    const later = { ...action, startDate: "2027-02-03" as CreatedAtLocal };
    const result = actionProgress({ goal, action: later, days: { "2027-02-02": day, "2027-02-03": day }, today: "2027-02-04" });
    expect(result.count).toBe(1);
    expect(result.consistency).toBeUndefined();
    expect(result.heatmap.find(cell => cell.date === "2027-02-02")?.eligible).toBe(false);
  });
  it("counts existing journal activities once per day and bounds monthly targets by month length", () => {
    const linked: GoalAction = { ...action, source: "body.strengthTraining", period: "month", targetDays: 31 };
    const days = { "2027-02-01": { ids: [], activities: ["body.strengthTraining"] }, "2027-02-02": day };
    const result = actionProgress({ goal, action: linked, days, today: "2027-02-28" });
    expect(result.count).toBe(1);
    expect(result.target).toBe(28);
  });
  it("uses the latest dated value for decreasing and increasing outcome targets", () => {
    const measured = { ...goal, measurements: [{ date: "2027-02-01" as CreatedAtLocal, value: 25 }, { date: "2027-03-01" as CreatedAtLocal, value: 50 }] };
    expect(outcomeProgress(measured, "2027-02-15")).toMatchObject({ current: 25, progress: 75 });
    expect(outcomeProgress({ ...measured, target: { baseline: 0, value: 100, unit: "songs" } }, "2027-03-01")).toMatchObject({ current: 50, progress: 50 });
  });
  it("rejects out-of-range weekly frequency and reversed dates", () => {
    expect(Goal.decode({ ...goal, actions: [{ ...action, targetDays: 8 }] }).isLeft()).toBe(true);
    expect(Goal.decode({ ...goal, targetDate: "2026-12-31" }).isLeft()).toBe(true);
  });
});
