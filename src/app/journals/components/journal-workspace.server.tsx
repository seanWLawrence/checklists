import { Suspense, type ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { JournalTimeline } from "./journal-timeline.server";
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
    <div className="mx-auto grid w-full min-w-0 max-w-[80rem] gap-6 lg:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)] lg:items-start lg:gap-8 xl:gap-12">
      <aside className={cn("order-2 min-w-0 lg:order-1 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:border-r lg:border-border lg:pr-6", !isHome && "hidden lg:block")}>
        <Suspense fallback={<TimelineFallback />}>
          {timeline ?? <JournalTimeline selectedDate={selectedDate} />}
        </Suspense>
      </aside>
      <div className="order-1 min-w-0 lg:order-2">
        {!isHome && (
          <Link href={selectedDate ? `/journals?sinceYear=${selectedDate.slice(0, 4)}` : "/journals"} className={cn(buttonVariants({ variant: "ghost" }), "mb-3 lg:hidden")}>
            <ArrowLeft aria-hidden="true" /> All entries
          </Link>
        )}
        {children}
      </div>
    </div>
  );
}

function TimelineFallback() {
  return <div aria-busy="true" className="space-y-4">
    <span role="status" className="sr-only">Loading entries…</span>
    <div className="space-y-4 px-3">
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-7 w-full pointer-coarse:h-9" />
    </div>
    {Array.from({ length: 5 }, (_, index) => <div key={index} className="space-y-2 p-3"><Skeleton className="h-4 w-28" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-3/4" /></div>)}
  </div>;
}
