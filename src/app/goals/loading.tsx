import { Heading } from "@/components/heading";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return <main className="space-y-5" aria-busy="true"><span role="status" className="sr-only">Loading goals…</span><header className="flex justify-between"><Heading level={1}>Goals</Heading><Skeleton className="h-7 w-28 pointer-coarse:h-9" /></header><Skeleton className="h-7 w-24 pointer-coarse:h-9" /><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[0,1,2].map(i => <Card className="p-4 gap-4" key={i}><Skeleton className="h-5 w-40" />{[0,1].map(j => <div key={j} className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-2 w-full" /><Skeleton className="h-3 w-full" /></div>)}</Card>)}</div></main>;
}
