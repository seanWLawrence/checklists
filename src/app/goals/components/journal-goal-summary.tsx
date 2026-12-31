import { Check } from "lucide-react";
import { loadGoals } from "../model/goals.model";
import { getTrackedActivities } from "@/app/journals/lib/journal-check-in";
import type { Journal } from "@/app/journals/journal.types";
import { isActionDone } from "../lib/goal-progress";

export async function JournalGoalSummary({ journal }: { journal: Journal }) {
  const goals = await loadGoals(journal.user).catch(() => []);
  const day = { ids: journal.checkIn.goalActionIds ?? [], activities: getTrackedActivities({ checkIn: journal.checkIn }).map(a => a.key) };
  const completed = goals.flatMap(goal => goal.actions.filter(action => isActionDone(action, day) && (day.ids.includes(action.id) || (journal.createdAtLocal >= goal.startDate && journal.createdAtLocal <= goal.targetDate && journal.createdAtLocal >= action.startDate))).map(action => ({ ...action, goal: goal.title })));
  if (!completed.length) return null;
  return <section aria-label="Goal check-in" className="space-y-2"><h2 className="text-sm font-semibold">Goals</h2><ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">{completed.map(action => <li key={action.id} className="flex items-center gap-2 text-sm"><Check className="size-4 shrink-0 text-primary dark:text-sidebar-primary" aria-hidden="true" /><span>{action.label} <span className="text-xs text-muted-foreground">· {action.goal}</span></span></li>)}</ul></section>;
}
