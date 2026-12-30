import { Heading } from "@/components/heading";
import { Skeleton } from "@/components/ui/skeleton";
import { JournalTimelineSkeleton, JournalWorkspaceFrame } from "./components/journal-workspace-frame";

export default function Loading() {
  return (
    <main aria-busy="true">
      <JournalWorkspaceFrame isHome timeline={<JournalTimelineSkeleton />}>
      <div className="space-y-5 lg:mx-auto lg:max-w-3xl">
        <Heading level={1}>Journals</Heading>
        <Skeleton className="h-4 w-64 max-w-full" />
        <div className="space-y-4 rounded-lg bg-[var(--mobile-accent-bg)] p-4 sm:p-6">
          <div className="flex items-center gap-3"><Skeleton className="size-10 bg-background/70" /><Skeleton className="h-5 w-36" /></div>
          <div className="flex flex-wrap gap-2">{[0, 1, 2].map((index) => <Skeleton key={index} className="h-7 w-20 pointer-coarse:h-9" />)}</div>
        </div>
      </div>
      </JournalWorkspaceFrame>
    </main>
  );
}
