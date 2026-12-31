import { beforeEach, describe, expect, it, vi } from "vitest";
import { EitherAsync } from "purify-ts/EitherAsync";
import { mutateGoal } from "./actions";
import { Goal } from "./goals.types";

const mocks = vi.hoisted(() => ({ login: vi.fn(), load: vi.fn(), save: vi.fn(), revalidate: vi.fn() }));
vi.mock("@/lib/auth/validate-user-logged-in", () => ({ validateUserLoggedIn: mocks.login }));
vi.mock("./model/goals.model", () => ({ loadGoal: mocks.load, saveGoal: mocks.save }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("@/lib/logger", () => ({ logger: { warn: vi.fn() } }));
const state = { ok: false, message: "" };
const account = { username: "synthetic" };
const form = (fields: Record<string, string>) => { const f = new FormData(); for (const [k,v] of Object.entries(fields)) f.set(k,v); return f; };
const id = "2b2a9e99-90f2-4af1-9b19-6b323392656d";
const prior = Goal.decode({ id, revision: id, title: "Test goal", startDate: "2027-01-01", targetDate: "2027-12-31", archived: false, actions: [], measurements: [], target: { baseline: 0, value: 100, unit: "units" } }).unsafeCoerce();
beforeEach(() => { vi.resetAllMocks(); mocks.login.mockReturnValue(EitherAsync(async () => account)); mocks.load.mockResolvedValue(prior); mocks.save.mockResolvedValue(true); });

describe("goal mutations", () => {
  it("creates only the goal supplied by the signed-in user", async () => {
    const result = await mutateGoal(state, form({ intent: "create", title: "Custom", startDate: "2027-01-01", targetDate: "2027-12-31", username: "other" }));
    expect(result.ok).toBe(true);
    expect(mocks.save).toHaveBeenCalledWith(account, expect.objectContaining({ title: "Custom", actions: [], measurements: [] }), undefined);
  });
  it("adds an action that can link to a journal activity", async () => {
    expect((await mutateGoal(state, form({ intent: "add-action", id, revision: id, label: "Lift", period: "week", targetDays: "4", actionStartDate: "2027-01-01", source: "body.strengthTraining" }))).ok).toBe(true);
    expect(mocks.save).toHaveBeenCalledWith(account, expect.objectContaining({ actions: [expect.objectContaining({ source: "body.strengthTraining", targetDays: 4 })] }), id);
  });
  it("corrects a dated outcome without multiplying observations, archives without deleting", async () => {
    mocks.load.mockResolvedValue({ ...prior, measurements: [{ date: "2027-01-02", value: 10 }] });
    expect((await mutateGoal(state, form({ intent: "measure", id, revision: id, measurementDate: "2027-01-02", measurement: "12" }))).ok).toBe(true);
    expect(mocks.save).toHaveBeenCalledWith(account, expect.objectContaining({ measurements: [{ date: "2027-01-02", value: 12 }] }), id);
    expect((await mutateGoal(state, form({ intent: "archive", id, revision: id }))).ok).toBe(true);
    expect(mocks.save).toHaveBeenLastCalledWith(account, expect.objectContaining({ archived: true, measurements: [{ date: "2027-01-02", value: 10 }] }), id);
  });
  it("refuses unknown or stale records and invalid action frequencies without writing", async () => {
    mocks.load.mockResolvedValueOnce(null);
    expect((await mutateGoal(state, form({ intent: "archive", id, revision: id }))).ok).toBe(false);
    expect((await mutateGoal(state, form({ intent: "archive", id, revision: "stale" }))).ok).toBe(false);
    expect((await mutateGoal(state, form({ intent: "add-action", id, revision: id, label: "Bad", period: "week", targetDays: "8", actionStartDate: "2027-01-01" }))).ok).toBe(false);
    expect(mocks.save).not.toHaveBeenCalled();
  });
});
