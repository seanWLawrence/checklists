"use server";

import { revalidatePath } from "next/cache";
import { validateUserLoggedIn } from "@/lib/auth/validate-user-logged-in";
import { logger } from "@/lib/logger";
import { Goal, type GoalAction } from "./goals.types";
import { loadGoal, saveGoal } from "./model/goals.model";
import { GoalId } from "./lib/goal-id";
import { CreatedAtLocal } from "@/app/journals/journal.types";
import { JOURNAL_ACTIVITY_GROUPS } from "@/app/journals/lib/journal-check-in";

export type GoalFormState = { message: string; ok: boolean; nonce?: string };
const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const date = (form: FormData, key: string) => CreatedAtLocal.decode(text(form, key)).unsafeCoerce();
const num = (form: FormData, key: string) => { const value = text(form, key); if (!value || !Number.isFinite(Number(value))) throw new Error("Invalid number"); return Number(value); };
const sources = new Set(JOURNAL_ACTIVITY_GROUPS.flatMap(group => group.fields.map(field => `${group.key}.${field.key}`)));

export async function mutateGoal(_previous: GoalFormState, form: FormData): Promise<GoalFormState> {
  const login = await validateUserLoggedIn({ variant: "server-action" }).run();
  if (login.isLeft()) return { message: "Sign in again to save your changes.", ok: false };
  const user = login.unsafeCoerce();
  try {
    const intent = text(form, "intent");
    const id = intent === "create" ? crypto.randomUUID() : GoalId.decode(text(form, "id")).unsafeCoerce();
    const prior = intent === "create" ? null : await loadGoal(user, id);
    if (intent !== "create" && (!prior || prior.revision !== text(form, "revision"))) return { message: "This goal changed. Refresh before editing it again.", ok: false };
    let next: Goal;
    if (intent === "create" || intent === "edit") {
      const hasTarget = text(form, "unit") !== "" || text(form, "baseline") !== "" || text(form, "target") !== "";
      if (prior?.measurements.length && (!hasTarget || text(form, "unit") !== prior.target?.unit)) return { ok: false, message: "Keep the same unit when measurement history exists." };
      next = {
        id, revision: crypto.randomUUID(), title: text(form, "title"), description: text(form, "description") || undefined,
        startDate: date(form, "startDate"), targetDate: date(form, "targetDate"), archived: prior?.archived ?? false,
        actions: prior?.actions ?? [], measurements: prior?.measurements ?? [],
        target: hasTarget ? { unit: text(form, "unit"), baseline: num(form, "baseline"), value: num(form, "target") } : undefined,
      };
    } else if (prior) {
      next = { ...prior, revision: crypto.randomUUID() };
      if (intent === "archive" || intent === "restore") next.archived = intent === "archive";
      else if (intent === "add-action" || intent === "edit-action") {
        const existing = intent === "edit-action" ? prior.actions.find(a => a.id === text(form, "actionId")) : undefined;
        if (intent === "edit-action" && !existing) throw new Error("Unknown action");
        const source = text(form, "source") || undefined;
        if (source && !sources.has(source)) throw new Error("Invalid source");
        // Changing the tracking source would reinterpret historical check-ins.
        // Archive the old action and create a new one instead.
        if (existing && existing.source !== source) throw new Error("Cannot change tracking source");
        const period = text(form, "period");
        if (period !== "week" && period !== "month") throw new Error("Invalid period");
        const action: GoalAction = { id: existing?.id ?? crypto.randomUUID(), label: text(form, "label"), period, targetDays: num(form, "targetDays"), startDate: existing?.startDate ?? date(form, "actionStartDate"), archived: existing?.archived ?? false, source };
        next.actions = existing ? prior.actions.map(a => a.id === existing.id ? action : a) : [...prior.actions, action];
      } else if (intent === "archive-action" || intent === "restore-action") {
        const actionId = GoalId.decode(text(form, "actionId")).unsafeCoerce();
        if (!prior.actions.some(a => a.id === actionId)) throw new Error("Unknown action");
        next.actions = prior.actions.map(a => a.id === actionId ? { ...a, archived: intent === "archive-action" } : a);
      } else if (intent === "measure") {
        if (!prior.target) throw new Error("No measurement configured");
        const measurement = { date: date(form, "measurementDate"), value: num(form, "measurement") };
        if (measurement.date < prior.startDate) throw new Error("Measurement before goal start");
        next.measurements = [...prior.measurements.filter(m => m.date !== measurement.date), measurement].sort((a, b) => a.date.localeCompare(b.date));
      } else throw new Error("Unknown operation");
    } else throw new Error("Unknown goal");
    const validated = Goal.decode(next);
    if (validated.isLeft()) return { ok: false, message: "Check the dates, name, measurement and frequency." };
    if (!await saveGoal(user, validated.unsafeCoerce(), prior?.revision)) return { ok: false, message: "This goal changed. Refresh and try again." };
    revalidatePath("/goals");
    revalidatePath("/journals");
    return { ok: true, message: "Saved", nonce: crypto.randomUUID() };
  } catch {
    logger.warn("Could not save goal configuration");
    return { ok: false, message: "Couldn’t save. Check your fields or try again." };
  }
}
