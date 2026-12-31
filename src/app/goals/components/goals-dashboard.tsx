"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, ChevronDown, Plus, Target } from "lucide-react";
import { Heading } from "@/components/heading";
import { Button } from "@/components/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/textarea";
import { Label } from "@/components/label";
import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/link-button";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { JOURNAL_ACTIVITY_GROUPS } from "@/app/journals/lib/journal-check-in";
import type { CreatedAtLocal } from "@/app/journals/journal.types";
import type { Goal, GoalAction } from "../goals.types";
import { mutateGoal, type GoalFormState } from "../actions";
import { actionProgress, localToday, outcomeProgress, type GoalDay } from "../lib/goal-progress";

const subscribe = () => () => {};
const selectClass = "h-7 pointer-coarse:h-9 w-full min-w-0 rounded-md border border-input bg-input/20 px-2 text-base pointer-fine:md:text-xs dark:bg-input/30 outline-none focus-visible:ring-2 focus-visible:ring-ring/30";
const sourceOptions = JOURNAL_ACTIVITY_GROUPS.flatMap(group => group.fields.map(field => ({ value: `${group.key}.${field.key}`, label: `${group.label} · ${field.label}` })));

function MutationForm({ goal, intent, action, children, submit, className, resetOnSuccess = false }: { goal?: Goal; intent: string; action?: GoalAction; children?: React.ReactNode; submit: string; className?: string; resetOnSuccess?: boolean }) {
  const router = useRouter();
  const [result, setResult] = useState<GoalFormState>({ ok: false, message: "" });
  const [pending, startTransition] = useTransition();
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(async () => {
      try {
        const next = await mutateGoal(result, data); setResult(next);
        if (next.ok) { if (resetOnSuccess) form.reset(); router.refresh(); }
      } catch { setResult({ ok: false, message: "Couldn’t confirm the save. Refresh before retrying." }); }
    });
  };
  return <form method="post" onSubmit={onSubmit} className={cn("space-y-2", className)}>
    <input type="hidden" name="intent" value={intent} />
    {goal && <><input type="hidden" name="id" value={goal.id} /><input type="hidden" name="revision" value={goal.revision} /></>}
    {action && <input type="hidden" name="actionId" value={action.id} />}
    {children}
    <div className="flex flex-wrap items-center gap-2">
      <Button type="submit" variant={intent.startsWith("archive") || intent.startsWith("restore") ? "outline" : "primary"} disabled={pending}>{pending ? "Saving…" : submit}</Button>
      {result.message && <span role={result.ok ? "status" : "alert"} className={cn("text-xs", result.ok ? "text-muted-foreground" : "text-destructive")}>{result.message}</span>}
    </div>
  </form>;
}

function GoalFields({ goal, today }: { goal?: Goal; today: CreatedAtLocal }) {
  // Upcoming annual goals default to the next year in December; all dates are editable.
  const year = Number(today.slice(0, 4)) + (today.slice(5, 7) === "12" ? 1 : 0);
  const defaultStart = `${year}` === today.slice(0, 4) ? today : `${year}-01-01`;
  return <>
    <Label label="Goal"><Input name="title" defaultValue={goal?.title ?? ""} required maxLength={120} placeholder="What do you want to accomplish?" /></Label>
    <Label label="Details (optional)"><Textarea name="description" defaultValue={goal?.description ?? ""} rows={2} maxLength={1000} /></Label>
    <div className="grid grid-cols-2 gap-2">
      <Label label="Start date"><Input type="date" name="startDate" defaultValue={goal?.startDate ?? defaultStart} required /></Label>
      <Label label="Target date"><Input type="date" name="targetDate" defaultValue={goal?.targetDate ?? `${year}-12-31`} required /></Label>
    </div>
    <details open={goal?.target ? true : undefined} className="space-y-2">
      <summary className="cursor-pointer text-xs font-medium text-muted-foreground">Optional outcome measurement</summary>
      <div className="grid grid-cols-2 gap-2">
        <Label label="Starting value"><Input name="baseline" type="number" step="any" defaultValue={goal?.target ? String(goal.target.baseline) : ""} /></Label>
        <Label label="Target value"><Input name="target" type="number" step="any" defaultValue={goal?.target ? String(goal.target.value) : ""} /></Label>
      </div>
      <Label label="Unit"><Input name="unit" placeholder="Songs, lb, dollars…" defaultValue={goal?.target?.unit ?? ""} maxLength={120} /></Label>
    </details>
  </>;
}

function ActionFields({ action, goal, today }: { action?: GoalAction; goal: Goal; today: CreatedAtLocal }) {
  const [period, setPeriod] = useState(action?.period ?? "week");
  return <>
    <Label label="Action"><Input name="label" required maxLength={120} defaultValue={action?.label} placeholder="Work on a song, lift weights…" /></Label>
    <div className="grid grid-cols-2 gap-2">
      <Label label="Days per period"><Input name="targetDays" type="number" min={1} max={period === "week" ? 7 : 31} step={1} required defaultValue={String(action?.targetDays ?? 5)} /></Label>
      <Label label="Period"><select className={selectClass} name="period" value={period} onChange={event => setPeriod(event.target.value === "month" ? "month" : "week")}><option value="week">Week</option><option value="month">Month</option></select></Label>
    </div>
    {!action && <Label label="Start date"><Input type="date" name="actionStartDate" required defaultValue={goal.startDate > today ? goal.startDate : today} /></Label>}
    {action ? <input type="hidden" name="source" value={action.source ?? ""} /> : <Label label="Tracking source"><select name="source" className={selectClass} defaultValue=""><option value="">New journal checkbox</option>{sourceOptions.map(option => <option key={option.value} value={option.value}>{option.label} (existing activity)</option>)}</select></Label>}
  </>;
}

function Heatmap({ cells }: { cells: ReturnType<typeof actionProgress>["heatmap"] }) {
  const done = cells.filter(cell => cell.done).length;
  return <div className="space-y-1">
    <div role="img" aria-label={`${done} completed days in the last 28 days`} className="grid grid-cols-[repeat(28,minmax(0,1fr))] gap-0.5">
      {cells.map(cell => <span key={cell.date} title={`${cell.date}: ${!cell.eligible ? "outside tracking dates" : cell.done ? "done" : cell.journal ? "not completed" : "no journal"}`} className={cn("aspect-square rounded-[3px] max-h-4", cell.done ? "bg-primary dark:bg-sidebar-primary" : !cell.eligible ? "bg-transparent border border-dashed border-border" : cell.journal ? "bg-muted" : "bg-muted/40")} />)}
    </div>
    <div className="flex justify-between text-[10px] text-muted-foreground"><span>28 days ago</span><span>Today</span></div>
  </div>;
}

function ActionRow({ goal, action, days, today }: { goal: Goal; action: GoalAction; days: Record<string, GoalDay>; today: CreatedAtLocal }) {
  const progress = actionProgress({ goal, action, days, today });
  const source = sourceOptions.find(option => option.value === action.source);
  return <div className="min-w-0 space-y-2">
    <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="text-sm font-medium break-words">{action.label}</h3>{source && <p className="text-[11px] text-muted-foreground">Linked to {source.label.split(" · ")[1]}</p>}</div><div className="shrink-0 text-right"><p className="font-semibold tabular-nums text-sm">{progress.count}/{progress.target}</p><p className="text-[10px] text-muted-foreground">this {action.period}</p></div></div>
    <progress aria-label={`${action.label} this ${action.period}`} max={progress.target} value={Math.min(progress.count, progress.target)} className="block h-1.5 w-full accent-primary dark:accent-sidebar-primary" />
    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground"><span>{action.period === "week" ? "Last 4 complete weeks" : "Last complete month"}</span><span title="Calculated against the current target" className="tabular-nums font-medium text-foreground">{progress.consistency === undefined ? "Not enough history" : `${progress.consistency}%${action.period === "week" && progress.periods < 4 ? ` (${progress.periods} wk)` : ""}`}</span></div>
    <Heatmap cells={progress.heatmap} />
    <details className="text-xs text-muted-foreground space-y-2">
      <summary className="cursor-pointer w-fit">Edit action</summary>
      <MutationForm key={goal.revision} goal={goal} intent="edit-action" action={action} submit="Save action"><ActionFields goal={goal} action={action} today={today} /></MutationForm>
      <MutationForm goal={goal} intent="archive-action" action={action} submit="Archive action" />
    </details>
  </div>;
}

function GoalCard({ goal, days, today }: { goal: Goal; days: Record<string, GoalDay>; today: CreatedAtLocal }) {
  const progress = outcomeProgress(goal, today);
  const active = goal.actions.filter(action => !action.archived);
  const dateLabel = goal.targetDate.slice(0,4) === today.slice(0,4) ? goal.targetDate.slice(5) : goal.targetDate;
  return <Card className="min-w-0 p-4 md:p-5 gap-4">
    <header className="flex items-start justify-between gap-3"><div className="min-w-0 space-y-1"><h2 className="text-base font-semibold leading-snug break-words">{goal.title}</h2>{goal.description && <p className="whitespace-pre-wrap text-xs text-muted-foreground break-words">{goal.description}</p>}</div><span className="text-xs text-muted-foreground shrink-0">{goal.archived ? "Archived" : `By ${dateLabel}`}</span></header>
    {active.length > 0 ? <div className="space-y-5">{active.map(action => <ActionRow key={action.id} goal={goal} action={action} days={days} today={today} />)}</div> : <p className="text-sm text-muted-foreground">Add an action you can repeat.</p>}
    {!goal.archived && <details className="space-y-3"><summary className={cn(buttonVariants({ variant: "outline" }), "cursor-pointer w-fit list-none [&::-webkit-details-marker]:hidden")}><Plus aria-hidden="true" /> Add action</summary><MutationForm key={goal.revision} goal={goal} intent="add-action" submit="Add action" resetOnSuccess><ActionFields goal={goal} today={today} /></MutationForm></details>}
    {goal.target && progress && <div className="space-y-2">
      <div className="flex items-end justify-between gap-2"><div><span className="text-xs text-muted-foreground">Outcome</span><p className="text-lg font-semibold tabular-nums">{progress.current.toLocaleString()} <span className="text-xs font-normal text-muted-foreground">/ {goal.target.value.toLocaleString()} {goal.target.unit}</span></p></div><span className="text-xs text-muted-foreground">{progress.progress}%</span></div>
      <progress aria-label={`${goal.title} outcome progress`} max={100} value={progress.progress} className="block h-1.5 w-full accent-primary dark:accent-sidebar-primary" />
      <details className="space-y-2 text-xs"><summary className="cursor-pointer text-muted-foreground">Log measurement & history</summary>
        <MutationForm goal={goal} intent="measure" submit="Log value" resetOnSuccess><div className="grid grid-cols-2 gap-2"><Label label="Date"><Input type="date" name="measurementDate" defaultValue={today} min={goal.startDate} required /></Label><Label label={goal.target.unit}><Input name="measurement" type="number" step="any" required /></Label></div></MutationForm>
        <div className="max-h-40 overflow-y-auto space-y-1" aria-label="Measurement history">{[...goal.measurements].reverse().map(entry => <div key={entry.date} className="flex justify-between gap-2"><span className="text-muted-foreground">{entry.date}</span><span className="tabular-nums">{entry.value.toLocaleString()} {goal.target?.unit}</span></div>)}</div>
      </details>
    </div>}
    <details className="space-y-3 text-xs"><summary className="flex cursor-pointer items-center gap-1 text-muted-foreground list-none [&::-webkit-details-marker]:hidden"><ChevronDown className="size-3.5" aria-hidden="true" /> Manage goal</summary>
      <MutationForm goal={goal} intent="edit" submit="Save goal" key={goal.revision}><GoalFields goal={goal} today={today} /></MutationForm>
      {goal.actions.filter(action => action.archived).map(action => <div key={action.id} className="space-y-1"><p>{action.label} (archived)</p><MutationForm goal={goal} action={action} intent="restore-action" submit="Restore action" /></div>)}
      <MutationForm goal={goal} intent={goal.archived ? "restore" : "archive"} submit={goal.archived ? "Restore goal" : "Archive goal"} />
    </details>
  </Card>;
}

export function GoalsDashboard({ goals, days, serverToday }: { goals: Goal[]; days: Record<string, GoalDay>; serverToday: CreatedAtLocal }) {
  const today = useSyncExternalStore(subscribe, localToday, () => serverToday);
  const active = goals.filter(goal => !goal.archived);
  const archived = goals.filter(goal => goal.archived);
  const goalGrid = "grid gap-4 md:grid-cols-2 xl:grid-cols-3 items-start";
  return <main className="space-y-5">
    <header className="flex items-center justify-between gap-3"><Heading level={1}>Goals</Heading><LinkButton href="/journals" variant="outline">Today’s journal</LinkButton></header>
    <details className="space-y-3" open={active.length === 0 && archived.length === 0 ? true : undefined}>
      <summary className={cn(buttonVariants(), "cursor-pointer list-none w-fit [&::-webkit-details-marker]:hidden")}><Plus aria-hidden="true" /> New goal</summary>
      <Card className="p-4 max-w-lg"><MutationForm intent="create" submit="Create goal" resetOnSuccess><GoalFields today={today} /></MutationForm></Card>
    </details>
    {active.length === 0 ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Target aria-hidden="true" className="size-4" /> Start with a goal and the actions that move you toward it.</div> : <div className={goalGrid}>{active.map(goal => <GoalCard key={goal.id} goal={goal} days={days} today={today} />)}</div>}
    {archived.length > 0 && <details className="space-y-3"><summary className="flex items-center gap-2 cursor-pointer text-sm text-muted-foreground list-none [&::-webkit-details-marker]:hidden"><Archive className="size-4" aria-hidden="true" /> Archived ({archived.length})</summary><div className={goalGrid}>{archived.map(goal => <GoalCard key={goal.id} goal={goal} days={days} today={today} />)}</div></details>}
  </main>;
}
