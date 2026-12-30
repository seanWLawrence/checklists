import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { JournalTimeline } from "./journal-timeline.server";
import { JournalWorkspaceFrame, JournalTimelineSkeleton } from "./journal-workspace-frame";
import { cn } from "@/lib/cn";

export function JournalWorkspace({
  children,
  selectedDate,
  timeline,
}: {
  children: ReactNode;
  selectedDate?: string;
  /** Home supplies a timeline configured from URL filters. Other routes use the selected date. */
  timeline?: ReactNode;
}) {
  const isHome = timeline !== undefined;
  return (
    <JournalWorkspaceFrame isHome={isHome} timeline={
      <Suspense fallback={<JournalTimelineSkeleton />}>
        {timeline ?? <JournalTimeline selectedDate={selectedDate} />}
      </Suspense>
    }>
        {!isHome && (
          <Link href={selectedDate ? `/journals?sinceYear=${selectedDate.slice(0, 4)}` : "/journals"} className={cn(buttonVariants({ variant: "ghost" }), "mb-3 lg:hidden")}>
            <ArrowLeft aria-hidden="true" /> All entries
          </Link>
        )}
        {children}
    </JournalWorkspaceFrame>
  );
}
