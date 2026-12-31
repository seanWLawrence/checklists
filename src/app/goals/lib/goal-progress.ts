import type { CreatedAtLocal } from "@/app/journals/journal.types";
import type { Goal, GoalAction } from "../goals.types";

export type GoalDay = { ids: string[]; activities: string[] };
const utcDate = (date: string) => new Date(`${date}T00:00:00Z`);
const isoDate = (date: Date) => date.toISOString().slice(0, 10) as CreatedAtLocal;
export const addDays = (date: CreatedAtLocal, count: number) => {
  const value = utcDate(date);
  value.setUTCDate(value.getUTCDate() + count);
  return isoDate(value);
};
export const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` as CreatedAtLocal;
};
const startOfWeek = (date: CreatedAtLocal) => addDays(date, -((utcDate(date).getUTCDay() + 6) % 7));
const startOfMonth = (date: CreatedAtLocal) => `${date.slice(0, 7)}-01` as CreatedAtLocal;
const endOfMonth = (date: CreatedAtLocal) => {
  const first = utcDate(startOfMonth(date)); first.setUTCMonth(first.getUTCMonth() + 1); first.setUTCDate(0); return isoDate(first);
};
const countDays = (start: CreatedAtLocal, end: CreatedAtLocal) => Math.max(0, Math.round((utcDate(end).getTime() - utcDate(start).getTime()) / 86_400_000) + 1);
export function isActionDone(action: GoalAction, day?: GoalDay) {
  return !!day && (action.source ? day.activities.includes(action.source) : day.ids.includes(action.id));
}
export function actionProgress({ goal, action, days, today }: { goal: Goal; action: GoalAction; days: Record<string, GoalDay>; today: CreatedAtLocal }) {
  const startDate = goal.startDate > action.startDate ? goal.startDate : action.startDate;
  const eligible = (date: CreatedAtLocal) => date >= startDate && date <= goal.targetDate && date <= today;
  const done = (date: CreatedAtLocal) => eligible(date) && isActionDone(action, days[date]);
  const periodStart = action.period === "week" ? startOfWeek(today) : startOfMonth(today);
  const periodEnd = action.period === "week" ? addDays(periodStart, 6) : endOfMonth(today);
  const target = Math.min(action.targetDays, countDays(periodStart, periodEnd));
  const count = Array.from({ length: countDays(periodStart, periodEnd) }, (_, i) => addDays(periodStart, i)).filter(done).length;
  const periods = action.period === "week"
    ? Array.from({ length: 4 }, (_, i) => ({ from: addDays(periodStart, -7 * (i + 1)), to: addDays(periodStart, -7 * i - 1) }))
    : [{ from: startOfMonth(addDays(periodStart, -1)), to: addDays(periodStart, -1) }];
  // Do not penalize an action before it was started or for incomplete periods.
  const completePeriods = periods.filter(({ from, to }) => from >= startDate && to <= goal.targetDate);
  const ratios = completePeriods.map(({ from, to }) => Math.min(1, Array.from({ length: countDays(from, to) }, (_, i) => addDays(from, i)).filter(done).length / Math.min(action.targetDays, countDays(from, to))));
  return { count, target, consistency: ratios.length ? Math.round(100 * ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length) : undefined, periods: ratios.length,
    heatmap: Array.from({ length: 28 }, (_, index) => { const date = addDays(today, index - 27); return { date, eligible: eligible(date), done: done(date), journal: !!days[date] }; }),
  };
}
export function outcomeProgress(goal: Goal, today: CreatedAtLocal) {
  const measurement = goal.measurements.filter((entry) => entry.date <= today && entry.date >= goal.startDate).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!goal.target) return undefined;
  const current = measurement?.value ?? goal.target.baseline;
  const distance = goal.target.value - goal.target.baseline;
  const progress = distance === 0 ? (current === goal.target.value ? 100 : 0) : Math.max(0, Math.min(100, 100 * (current - goal.target.baseline) / distance));
  return { current, progress: Math.round(progress), measurement };
}
