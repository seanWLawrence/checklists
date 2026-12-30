import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import { Heading } from "@/components/heading";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { JournalAnalyticsLink } from "@/components/journal-analytics-link";
import { JournalAssetsLink } from "@/components/journal-assets-link";
import { loadJournalDates, loadJournalEntry } from "./journal-timeline-data.server";
import { getCreatedAtLocalsForYear } from "../model/get-created-at-locals-for-year.model";
import { groupCreatedAtLocals } from "../lib/group-created-at-locals.lib";
import type { CreatedAtLocal } from "../journal.types";
import { prettyDate } from "../lib/pretty-date.lib";
import { getTimelinePage, getTimelinePreview } from "../lib/journal-timeline.lib";
import { JournalSearchResults } from "./journal-search-results";
import type { JournalSemanticMatch } from "../lib/search-journals-semantic.lib";

type TimelineProps = {
  selectedDate?: string;
  sinceYear?: string;
  page?: string;
  q?: string;
  matches?: JournalSemanticMatch[];
};

function timelineHref({ year, page, q }: { year?: string; page: number; q: string }) {
  const params = new URLSearchParams();
  if (year) params.set("sinceYear", year);
  if (page > 1) params.set("page", String(page));
  if (q) params.set("q", q);
  return `/journals/entries${params.size ? `?${params}` : ""}`;
}

export async function JournalTimeline({ selectedDate, sinceYear, page, q = "", matches = [] }: TimelineProps) {
  // A selected year can still be read when an unrelated archive year has an invalid key.
  const requestedYear = sinceYear && /^\d{4}$/.test(sinceYear) ? sinceYear : selectedDate?.slice(0, 4) ?? String(new Date().getFullYear());
  const allDates = await loadJournalDates();
  const result = allDates.isLeft() && requestedYear
    ? await getCreatedAtLocalsForYear({ year: requestedYear }).run()
    : allDates;
  if (result.isLeft()) return (
    <section className="space-y-2">
      <Heading level={2}>Entries</Heading>
      <p role="alert" className="text-sm text-muted-foreground">Couldn’t load journal entries.</p>
      <Link href="/journals/entries" className={buttonVariants({ variant: "outline" })}>Back to entries</Link>
    </section>
  );

  const dates = result.orDefault([]);
  const year = sinceYear && /^\d{4}$/.test(sinceYear) ? sinceYear : undefined;
  const { visibleDates, currentPage, pageCount, total } = getTimelinePage({ dates, year, page, selectedDate });
  // Read at most one page of journal bodies, and never invoke AI for previews.
  const previews = await Promise.all((q ? [] : visibleDates).map(async (date) =>
    getTimelinePreview((await loadJournalEntry(date)).toMaybe().extract()),
  ));

  const monthly = groupCreatedAtLocals(visibleDates);
  const monthGroups = Object.entries(monthly).sort(([a], [b]) => Number(b) - Number(a)).flatMap(([year, months]) =>
    Object.entries(months as Record<number, CreatedAtLocal[]>).sort(([a], [b]) => Number(b) - Number(a)).map(([month, dates]) => ({
      key: `${year}-${month}`,
      title: new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(Number(year), Number(month) - 1, 1))),
      dates,
    })),
  );
  const previewByDate = new Map(visibleDates.map((date, index) => [date, previews[index]]));

  return (
    <section aria-label="Journal entries" className="min-w-0 space-y-4">
      <header className="space-y-2 px-3">
        <div className="flex items-center justify-between gap-2">
          <Heading level={2}>Entries</Heading>
          <Link href="/journals/new" className={buttonVariants({ variant: "outline" })}>
            <Plus aria-hidden="true" /> New entry
          </Link>
        </div>
        <div className="-ml-2 flex flex-wrap items-center gap-1">
          <Link href="/journals" className={buttonVariants({ variant: "ghost" })}>Today</Link>
          <JournalAnalyticsLink />
          <JournalAssetsLink />
        </div>
      </header>

      <form action="/journals/entries" method="get" className="space-y-2 px-3">
        {year && <input type="hidden" name="sinceYear" value={year} />}
        <label htmlFor="journal-search" className="block text-xs font-medium text-muted-foreground">Search by meaning</label>
        <div className="flex items-center gap-2">
          <Input id="journal-search" name="q" defaultValue={q} placeholder="A moment I felt grateful…" autoComplete="off" className="min-w-0 flex-1" />
          <button type="submit" aria-label="Search" className={buttonVariants({ size: "icon" })}>
            <Search aria-hidden="true" />
          </button>
        </div>
        {q && <Link href={timelineHref({ year, page: 1, q: "" })} className={cn(buttonVariants({ variant: "ghost" }), "-ml-2")}>Clear search</Link>}
        {year && <Link href={timelineHref({ page: 1, q })} className={buttonVariants({ variant: "ghost" })}>All years</Link>}
      </form>

      {allDates.isLeft() && <p role="status" className="px-3 text-xs text-muted-foreground">Some entries couldn’t load. Showing {requestedYear}.</p>}
      {q && <JournalSearchResults q={q} sinceYear={year} matches={matches} />}
      {!q && <div className="space-y-1">
        <div className="flex items-center justify-between gap-2 px-3 text-xs font-medium text-muted-foreground">
          <span>{total} {total === 1 ? "entry" : "entries"}</span>
        </div>
        {total === 0 ? <p className="px-3 py-4 text-sm text-muted-foreground">No journal entries yet.</p> : (
          <div className="space-y-4">
            {monthGroups.map((month) => (
              <section key={month.key} className="space-y-1">
                <h3 className="px-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">{month.title}</h3>
                <ul className="space-y-1">
            {month.dates.map((date) => {
              const preview = previewByDate.get(date);
              const selected = selectedDate === date;
              return (
                <li key={date}>
                  <Link href={`/journals/${date}`} prefetch={false} aria-current={selected ? "page" : undefined}
                    className={cn("block rounded-lg px-3 py-2.5 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50", selected && "bg-[var(--mobile-accent-bg)] ring-1 ring-primary/25")}>
                    <time dateTime={date} className="block text-sm font-medium">{prettyDate(date)}</time>
                    {preview?.excerpt && <p className="mt-1 line-clamp-2 break-words text-xs leading-relaxed text-muted-foreground">{preview.excerpt}</p>}
                    {preview && (preview.ratings.length > 0 || preview.assetCount > 0) && (
                      <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-[0.6875rem] text-muted-foreground">
                        {preview.ratings.map(({ label, value }) => (
                          <span key={label} className="inline-flex items-center gap-1" aria-label={`${label}: ${value} of 5`}>
                            <span>{label}</span>
                            <span aria-hidden="true" className="flex gap-px">
                              {[1, 2, 3, 4, 5].map((level) => <span key={level} className={cn("h-1.5 w-1.5 rounded-sm", level <= (value ?? 0) ? "bg-primary" : "bg-muted")} />)}
                            </span>
                          </span>
                        ))}
                        {preview.assetCount > 0 && <span>{preview.assetCount} {preview.assetCount === 1 ? "asset" : "assets"}</span>}
                      </div>
                    )}
                  </Link>
                </li>
              );
            })}
                </ul>
              </section>
            ))}
          </div>
        )}
        {pageCount > 1 && (
          <nav aria-label="Journal timeline pages" className="flex items-center justify-between gap-2 pt-3">
            {currentPage > 1 ? (
              <Link href={timelineHref({ year, page: currentPage - 1, q })} prefetch={false} className={buttonVariants({ variant: "ghost" })}><ChevronLeft aria-hidden="true" /> Newer</Link>
            ) : <span />}
            <span className="text-xs text-muted-foreground">{currentPage} / {pageCount}</span>
            {currentPage < pageCount ? (
              <Link href={timelineHref({ year, page: currentPage + 1, q })} prefetch={false} className={buttonVariants({ variant: "ghost" })}>Older <ChevronRight aria-hidden="true" /></Link>
            ) : <span />}
          </nav>
        )}
      </div>}
    </section>
  );
}
