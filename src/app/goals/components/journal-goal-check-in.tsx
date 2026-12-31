"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Checkbox } from "@/components/ui/checkbox";
import type { Goal } from "../goals.types";
import { localToday } from "../lib/goal-progress";
import { JOURNAL_ACTIVITY_GROUPS } from "@/app/journals/lib/journal-check-in";

export type JournalGoal = Pick<Goal, "id" | "title" | "startDate" | "targetDate" | "archived" | "actions">;
const subscribe = () => () => {};
const sourceLabels = new Map(JOURNAL_ACTIVITY_GROUPS.flatMap(group => group.fields.map(field => [`${group.key}.${field.key}`, field.label])));

export function JournalGoalCheckIn({ goals, initialIds = [], date, serverToday, loadFailed }: { goals: JournalGoal[]; initialIds?: string[]; date?: string; serverToday?: string; loadFailed?: boolean }) {
  const local = useSyncExternalStore(subscribe, localToday, () => serverToday ?? date ?? "");
  const checkInDate = date || local;
  const [selected, setSelected] = useState(initialIds);
  const visible = goals.map(goal => ({ ...goal, actions: goal.actions.filter(action =>
    selected.includes(action.id) || (!goal.archived && !action.archived && checkInDate >= goal.startDate && checkInDate <= goal.targetDate && checkInDate >= action.startDate),
  ) })).filter(goal => goal.actions.length);
  // Unknown or archived selections remain in the payload unless explicitly unchecked.
  return <>
    {!loadFailed && (goals.length > 0 || initialIds.length > 0) && <input type="hidden" name="goalActionIds" value={JSON.stringify(selected)} readOnly />}
    {loadFailed && <p className="text-xs text-muted-foreground" role="status">Goals couldn’t load. Existing goal check-ins will be preserved.</p>}
    {visible.length > 0 && <section aria-labelledby="journal-goals-heading" className="space-y-2" id="journal-goals">
      <div className="flex items-center justify-between gap-2"><h2 id="journal-goals-heading" className="text-sm font-semibold">Goals</h2><Link href="/goals" className="text-xs text-muted-foreground hover:text-foreground">Manage goals</Link></div>
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {visible.map(goal => <fieldset key={goal.id} className="min-w-0 space-y-1"><legend className="text-xs font-medium text-muted-foreground">{goal.title}</legend>
          {goal.actions.map(action => action.source ? <p key={action.id} className="text-xs text-muted-foreground py-1">{action.label} <span className="text-muted-foreground">· {sourceLabels.get(action.source) ?? "Journal activity"}</span></p> : <label key={action.id} className="flex min-h-8 items-center gap-2 text-sm pointer-coarse:min-h-10 cursor-pointer">
            <Checkbox checked={selected.includes(action.id)} onCheckedChange={checked => setSelected(current => checked === true ? [...new Set([...current, action.id])] : current.filter(id => id !== action.id))} />
            <span className="min-w-0 break-words">{action.label}{action.archived || goal.archived ? <span className="ml-1 text-xs text-muted-foreground">(archived)</span> : null}</span>
          </label>)}
        </fieldset>)}
      </div>
    </section>}
  </>;
}
