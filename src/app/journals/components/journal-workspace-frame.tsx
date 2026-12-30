import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

export function JournalWorkspaceFrame({ timeline, children, isHome = false }: {
  timeline: ReactNode;
  children: ReactNode;
  isHome?: boolean;
}) {
  return (
    <div className="mx-auto grid w-full min-w-0 max-w-[80rem] gap-6 lg:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)] lg:items-start lg:gap-8 xl:gap-12">
      <aside className={cn("order-2 min-w-0 lg:order-1 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:[scrollbar-gutter:stable] lg:border-r lg:border-border lg:pr-6", !isHome && "hidden lg:block")}>
        {timeline}
      </aside>
      <div className="order-1 min-w-0 lg:order-2">
        {children}
      </div>
    </div>
  );
}

export function JournalTimelineSkeleton() {
  return (
    <div aria-busy="true" className="min-w-0 space-y-4" data-slot="journal-timeline-skeleton">
      <span role="status" className="sr-only">Loading entries…</span>
      <div className="space-y-2 px-3">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-7 w-20 pointer-coarse:h-9" />
        </div>
        <div className="flex gap-1">
          <Skeleton className="h-7 w-16 pointer-coarse:h-9" />
          <Skeleton className="h-7 w-14 pointer-coarse:h-9" />
        </div>
      </div>
      <div className="space-y-2 px-3">
        <div className="space-y-1">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-full pointer-coarse:h-9" />
        </div>
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1 space-y-1">
            <Skeleton className="h-3 w-10" />
            <Skeleton className="h-7 w-full pointer-coarse:h-9" />
          </div>
          <Skeleton className="h-7 w-16 pointer-coarse:h-9" />
        </div>
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2 px-3">
          <Skeleton className="h-3 w-10" />
          <Skeleton className="h-3 w-14" />
        </div>
        <div className="space-y-1">
          <Skeleton className="ml-3 h-3 w-24" />
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="space-y-2 px-3 py-2.5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
