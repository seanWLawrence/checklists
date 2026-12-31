// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, it, expect } from "vitest";
import { JournalGoalCheckIn, type JournalGoal } from "./journal-goal-check-in";
import { getJournalCheckInFromFormData } from "@/app/journals/lib/journal-check-in";

beforeAll(() => { if (!HTMLElement.prototype.getAnimations) Object.defineProperty(HTMLElement.prototype, "getAnimations", { value: () => [], configurable: true }); });
afterEach(cleanup);
const id = "2b2a9e99-90f2-4af1-9b19-6b323392656d";
const a = "7f34b405-db22-416d-a867-a723bc246bac";
const b = "7f34b405-db22-416d-a867-a723bc246bad";
const goal: JournalGoal = { id, title: "Test goal", startDate: "2027-01-01", targetDate: "2027-12-31", archived: false, actions: [{ id: a, label: "Practice", targetDays: 5, period: "week", startDate: "2027-01-01", archived: false, source: undefined }, { id: b, label: "Lift", targetDays: 4, period: "week", startDate: "2027-01-01", archived: false, source: "body.strengthTraining" }] };
const formData = () => { const form = new FormData(document.querySelector("form")!); for (const key of ["ratingMood", "ratingEnergy", "ratingProductivity"]) form.set(key, "3"); return form; };
describe("journal goal check-ins", () => {
  it("writes selected IDs without creating duplicate controls for linked journal activities", () => {
    render(<form><JournalGoalCheckIn goals={[goal]} date="2027-02-01" /></form>);
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    fireEvent.click(screen.getByRole("checkbox", { name: "Practice" }));
    expect(getJournalCheckInFromFormData({ formData: formData() }).unsafeCoerce().goalActionIds).toEqual([a]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Practice" }));
    expect(getJournalCheckInFromFormData({ formData: formData() }).unsafeCoerce().goalActionIds).toEqual([]);
  });
  it("retains unknown and archived historical selections and skips future goals", () => {
    render(<form><JournalGoalCheckIn goals={[{ ...goal, archived: true }]} initialIds={[a, b]} date="2026-12-30" /></form>);
    expect(formData().get("goalActionIds")).toBe(JSON.stringify([a,b]));
    expect(screen.getByRole("checkbox", { name: /Practice/ })).toBeTruthy();
  });
  it("does not send a clear when the goals lookup fails", () => {
    render(<form><JournalGoalCheckIn goals={[]} initialIds={[a]} date="2027-01-01" loadFailed /></form>);
    expect(formData().get("goalActionIds")).toBeNull();
    expect(getJournalCheckInFromFormData({ formData: formData() }).unsafeCoerce().goalActionIds).toBeUndefined();
  });
});
