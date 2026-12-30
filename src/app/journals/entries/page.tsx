import { Suspense } from "react";
import { JournalTimeline } from "../components/journal-timeline.server";
import { JournalTimelineSkeleton } from "../components/journal-workspace-frame";
import { searchJournalsSemantic } from "../lib/search-journals-semantic.lib";
import { parseSinceYear } from "../lib/parse-since-year.lib";

export const dynamic = "force-dynamic";

export default async function JournalEntries({ searchParams }: {
  searchParams?: Promise<{ sinceYear?: string; q?: string; page?: string }>;
}) {
  const params = await searchParams;
  // Respect older year-specific bookmarks; the current browsing UI defaults to every year.
  const sinceYear = typeof params?.sinceYear === "string" ? parseSinceYear(params.sinceYear.trim()).toMaybe().extract() : undefined;
  const q = typeof params?.q === "string" ? params.q.trim() : "";
  const result = q ? await searchJournalsSemantic({ query: q, sinceYear }).run() : undefined;

  return (
    <main className="mx-auto w-full min-w-0 max-w-3xl space-y-4">
      <Suspense fallback={<JournalTimelineSkeleton />}>
        <JournalTimeline sinceYear={sinceYear} q={q} page={params?.page} matches={result?.orDefault([])} />
      </Suspense>
      {result?.isLeft() && <p role="alert" className="px-3 text-sm text-muted-foreground">Search couldn’t finish. Please try again.</p>}
    </main>
  );
}
