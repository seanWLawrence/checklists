import { Heading } from "@/components/heading";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" className="mx-auto w-full min-w-0 max-w-6xl space-y-6">
      <span role="status" className="sr-only">Loading journal assets…</span>
      <header className="space-y-3">
        <Skeleton className="h-7 w-20" />
        <Heading level={1}>Journal assets</Heading>
      </header>
      <Card className="gap-3 px-4">
        <Skeleton className="h-4 w-24" />
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <Skeleton className="h-9 w-full" /><Skeleton className="h-9 w-full" /><Skeleton className="h-7 w-20" />
        </div>
        <Skeleton className="h-4 w-44" />
      </Card>
      <Skeleton className="h-5 w-20" />
      <div className="grid gap-3 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <Card key={index} className="gap-3 px-4">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-36 w-full" />
          </Card>
        ))}
      </div>
    </div>
  );
}
