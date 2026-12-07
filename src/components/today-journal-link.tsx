import { LinkButton } from "./link-button";

export function TodayJournalLink() {
  return <LinkButton href="/journals/new?today=1" variant="ghost">Today</LinkButton>;
}
