import { Heading } from "@/components/heading";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" className="mx-auto w-full max-w-6xl space-y-6">
      <span role="status" className="sr-only">Loading journal analytics…</span>
      <header className="space-y-3">
        <Skeleton className="h-7 w-20" />
        <Heading level={1}>Journal analytics</Heading>
        <Card className="px-4">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"><Skeleton className="h-9 w-full" /><Skeleton className="h-9 w-full" /><Skeleton className="h-7 w-28" /></div>
        </Card>
      </header>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {[0, 1, 2].map((index) => <Card key={index} className={`gap-2 px-4 ${index === 2 ? "col-span-2 md:col-span-1" : ""}`}><Skeleton className="h-3 w-24 max-w-full" /><Skeleton className="h-7 w-16" /></Card>)}
      </div>
      <Heading level={2}>Ratings</Heading>
      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1].map((index) => <Card key={index} className="gap-3 px-4"><Skeleton className="h-4 w-36" /><Skeleton className="h-64 w-full" /></Card>)}
      </div>
    </div>
  );
}
