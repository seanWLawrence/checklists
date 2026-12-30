import { Heading } from "@/components/heading";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main aria-busy="true" className="mx-auto grid w-full min-w-0 max-w-[80rem] gap-6 lg:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)] lg:gap-8 xl:gap-12">
      <span role="status" className="sr-only">Loading journals…</span>
      <aside className="order-2 space-y-4 lg:order-1 lg:border-r lg:border-border lg:pr-6">
        <div className="flex items-center justify-between"><Heading level={2}>Entries</Heading><Skeleton className="h-7 w-20 pointer-coarse:h-9" /></div>
        <Skeleton className="h-7 w-full pointer-coarse:h-9" />
        <Skeleton className="h-7 w-full pointer-coarse:h-9" />
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="space-y-2 rounded-lg p-3">
            <Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-3/4" />
          </div>
        ))}
      </aside>
      <div className="order-1 space-y-5 lg:order-2 lg:mx-auto lg:w-full lg:max-w-3xl">
        <Heading level={1}>Journals</Heading>
        <Skeleton className="h-4 w-64 max-w-full" />
        <div className="space-y-4 rounded-lg bg-[var(--mobile-accent-bg)] p-4 sm:p-6">
          <div className="flex items-center gap-3"><Skeleton className="size-10 bg-background/70" /><Skeleton className="h-5 w-36" /></div>
          <div className="flex flex-wrap gap-2">{[0, 1, 2].map((index) => <Skeleton key={index} className="h-7 w-20 pointer-coarse:h-9" />)}</div>
        </div>
      </div>
    </main>
  );
}
