import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth/get-user";
import { CreatedAtLocal } from "@/app/journals/journal.types";
import { Heading } from "@/components/heading";
import { LinkButton } from "@/components/link-button";
import { loadGoals, loadGoalDays } from "./model/goals.model";
import { GoalsDashboard } from "./components/goals-dashboard";

export default async function Goals() {
  const login = await getUser({});
  if (login.isNothing()) redirect("/login");
  const user = login.unsafeCoerce();
  const today = CreatedAtLocal.decode(new Date().toISOString().slice(0, 10)).unsafeCoerce();
  const data = await loadGoals(user).then(async goals => ({ goals, days: goals.length ? await loadGoalDays(user, today) : {} })).catch(() => null);
  if (!data) {
    return <main className="space-y-3"><Heading level={1}>Goals</Heading><p role="alert" className="text-sm text-muted-foreground">Couldn’t load your goals. Your saved data hasn’t been changed.</p><LinkButton href="/goals">Try again</LinkButton></main>;
  }
  return <GoalsDashboard goals={data.goals} days={data.days} serverToday={today} />;
}
