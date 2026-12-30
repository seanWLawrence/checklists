import { Suspense } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { loadJournalDates, loadJournalEntry } from "./components/journal-timeline-data.server";
import { getTimelinePreview } from "./lib/journal-timeline.lib";
import { prettyDate } from "./lib/pretty-date.lib";
import { JournalsYearRedirect } from "./components/journals-year-redirect";
import { Heading } from "@/components/heading";
import { JournalWorkspace } from "./components/journal-workspace.server";
import { JournalTimeline } from "./components/journal-timeline.server";
import { TodayJournalCard } from "./components/today-journal-card";
import { searchJournalsSemantic } from "./lib/search-journals-semantic.lib";
import { parseSinceYear } from "./lib/parse-since-year.lib";

export const dynamic = "force-dynamic";

export default async function Journals({
  searchParams,
}: {
  searchParams?: Promise<{ sinceYear?: string; q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const rawYear = typeof params?.sinceYear === "string" ? params.sinceYear.trim() : undefined;
  const sinceYear = rawYear === "all" ? rawYear : parseSinceYear(rawYear).toMaybe().extract();
  const q = typeof params?.q === "string" ? params.q.trim() : "";
  const result = q ? await searchJournalsSemantic({ query: q, sinceYear: sinceYear === "all" ? undefined : sinceYear }).run() : undefined;
  return (
    <main>
      <JournalWorkspace timeline={<JournalTimeline sinceYear={sinceYear} q={q} page={params?.page} matches={result?.orDefault([])} />}>
        <div className="space-y-5 lg:mx-auto lg:max-w-3xl">
          <header className="space-y-1">
            <Heading level={1}>Journals</Heading>
            <p className="text-sm text-muted-foreground">A space to remember, reflect, and make time for yourself.</p>
          </header>
          {!rawYear && !q && <Suspense fallback={null}><JournalsYearRedirect /></Suspense>}
          <TodayJournalCard wide />
          {!q && <Suspense fallback={<Skeleton className="hidden h-36 lg:block" />}><LatestEntry /></Suspense>}
          {result?.isLeft() && <p role="alert" className="text-sm text-muted-foreground">Search couldn’t finish. Please try again.</p>}

        </div>
      </JournalWorkspace>
    </main>
  );
}


async function LatestEntry() {
  const dates = (await loadJournalDates()).orDefault([]);
  const latest = [...dates].sort().at(-1);
  if (!latest) return null;
  const journal = (await loadJournalEntry(latest)).toMaybe().extract();
  const preview = getTimelinePreview(journal);
  if (!preview) return null;
  return (
    <Card className="hidden gap-3 px-4 lg:flex sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Most recent entry</p>
      <Heading level={2}>{prettyDate(latest)}</Heading>
      {preview.excerpt && <p className="text-sm leading-relaxed text-muted-foreground">{preview.excerpt}</p>}
      <div className="flex flex-wrap gap-2">
        {preview.ratings.map(({ label, value }) => <span key={label} className="rounded-md bg-muted px-2 py-1 text-xs">{label} {value}/5</span>)}
      </div>
      <Link href={`/journals/${latest}`} className={buttonVariants({ variant: "outline", className: "self-start" })}>Open entry</Link>
    </Card>
  );
}
