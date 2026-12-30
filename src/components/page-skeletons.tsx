import { Heading } from "@/components/heading";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { JournalTimelineSkeleton, JournalWorkspaceFrame } from "@/app/journals/components/journal-workspace-frame";

function LoadingLabel({ section }: { section?: string }) {
  return <span role="status" className="sr-only">Loading{section && " " + section}…</span>;
}

function CategorySkeleton() {
  return (
    <Card size="sm" className="gap-3 px-4 md:min-w-0 md:p-5">
      <Skeleton className="h-4 w-28" />
      <div className="flex flex-wrap gap-2 md:flex-col md:gap-1.5">
        {["w-32 md:w-full", "w-24 md:w-4/5", "w-36 md:w-3/4"].map((width) => (
          <Skeleton key={width} className={`h-7 pointer-coarse:h-9 ${width}`} />
        ))}
      </div>
    </Card>
  );
}

export function CollectionSkeleton({ title, search = false }: { title: string; search?: boolean }) {
  return (
    <main className="space-y-3 md:space-y-5" aria-busy="true">
      <LoadingLabel section={title.toLowerCase()} />
      <div className="flex items-center gap-3 md:justify-between">
        <Heading level={1}>{title}</Heading>
        <Skeleton className="h-7 w-24 pointer-coarse:h-9" />
      </div>
      {search && (
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-full max-w-xl pointer-coarse:h-9" />
        </div>
      )}
      <div className="space-y-3 md:grid md:grid-cols-2 md:items-start md:gap-4 md:space-y-0 lg:gap-5 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => <CategorySkeleton key={index} />)}
      </div>
    </main>
  );
}

export function JournalEntrySkeleton({ title }: { title: string }) {
  return (
    <main aria-busy="true">
      <JournalWorkspaceFrame timeline={<JournalTimelineSkeleton />}>
      <div className="min-w-0 space-y-4 md:space-y-5">
        <Skeleton className="h-7 w-20 lg:hidden pointer-coarse:h-9" />
        <Heading level={1}>{title}</Heading>
        <div className="space-y-3">
          <div className="flex gap-2"><Skeleton className="h-7 w-32 pointer-coarse:h-9" /><Skeleton className="h-7 w-24 pointer-coarse:h-9" /></div>
          <Skeleton className="h-3 w-56 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-x-6 gap-y-0.5 md:flex md:flex-wrap md:gap-x-8 md:gap-y-2">
          {[0,1,2].map(index => (
            <div key={index} className="flex items-center justify-between gap-2 md:justify-start md:gap-3">
              <Skeleton className="h-3 w-16" />
              <div className="flex gap-3 py-2">{[0,1,2,3,4].map(dot => <Skeleton key={dot} className="size-3.5 rounded-sm" />)}</div>
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-48 w-full md:h-64" />
        </div>
        <div className="space-y-2 rounded-lg bg-card p-2 md:p-3">
          <Skeleton className="h-4 w-24" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9.5rem),1fr))] gap-2 md:grid-cols-[repeat(auto-fill,minmax(min(100%,12.5rem),1fr))] md:gap-3">
            {[0,1,2,3].map(index => <div className="space-y-2" key={index}><Skeleton className="h-3 w-24" /><Skeleton className="h-7 w-48 max-w-full pointer-coarse:h-9" /></div>)}
          </div>
        </div>
      </div>
      </JournalWorkspaceFrame>
    </main>
  );
}

export function GenericPageSkeleton() {
  return (
    <main className="space-y-4 md:space-y-6" aria-busy="true">
      <LoadingLabel />
      <Skeleton className="h-8 w-40" />
      <Card className="max-w-3xl gap-3 px-4">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-7 w-full pointer-coarse:h-9" />
        <Skeleton className="h-7 w-2/3 pointer-coarse:h-9" />
      </Card>
    </main>
  );
}

export function EditorSkeleton({ title, log = false }: { title: string; log?: boolean }) {
  return (
    <main className="w-full space-y-5 md:mx-auto md:max-w-3xl" aria-busy="true">
      <LoadingLabel />
      <header className="space-y-1">
        <Heading level={1}>{title}</Heading>
        <Skeleton className="h-4 w-72 max-w-full" />
      </header>
      <Card className="gap-5 px-4 md:px-6">
        <div className="space-y-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-7 w-full pointer-coarse:h-9" />
        </div>
        <Skeleton className="h-3 w-24" />
        {log ? <><Skeleton className="h-28 w-full" /><Skeleton className="h-20 w-full" /></> : <Skeleton className="h-96 w-full" />}
        <Skeleton className="ml-auto h-7 w-16 pointer-coarse:h-9" />
      </Card>
    </main>
  );
}

export function DetailSkeleton() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-5" aria-busy="true">
      <LoadingLabel />
      <Skeleton className="h-8 w-56 max-w-full" />
      <Card className="gap-3 px-4">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
      </Card>
    </main>
  );
}

export function ApiTokensSkeleton() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-5" aria-busy="true">
      <LoadingLabel section="API tokens" />
      <header className="space-y-1">
        <Heading level={1}>API tokens</Heading>
        <Skeleton className="h-4 w-72 max-w-full" />
      </header>
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <Card className="gap-3 px-4 md:p-5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-7 w-full pointer-coarse:h-9" />
          </Card>
          <Card className="gap-3 px-4 md:p-5">
            <Skeleton className="h-4 w-24" />
            <div className="grid gap-2 sm:grid-cols-2">
              {Array.from({ length: 10 }, (_, index) => <Skeleton key={index} className="h-8 w-full" />)}
            </div>
          </Card>
        </div>
        <Card className="gap-4 px-4 md:p-5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </Card>
      </div>
    </main>
  );
}
