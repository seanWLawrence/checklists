import { FileAudio, Mic, PenLine } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export function TodayJournalCard({ wide = false }: { wide?: boolean }) {
  return (
    <Card className={cn("w-full items-start gap-4 bg-[var(--mobile-accent-bg)] px-4 text-foreground ring-0 sm:p-6", !wide && "max-w-prose")}>
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-background text-[var(--mobile-accent-fg)]">
          <Mic aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2 className="text-lg font-semibold">Today’s journal</h2>
          <p className="text-sm text-muted-foreground">Capture a thought, reflect, or check in with yourself.</p>
        </div>
      </div>
      <div className="flex w-full flex-wrap items-center gap-2">
        <Link href="/journals/new?today=1&focus=record" className={buttonVariants()}>
          <Mic aria-hidden="true" /> Record
        </Link>
        <Link href="/journals/new?today=1&focus=write" className={buttonVariants({ variant: "outline" })}>
          <PenLine aria-hidden="true" /> Write
        </Link>
        <Link href="/journals/new?today=1&focus=import" className={buttonVariants({ variant: "outline" })}>
          <FileAudio aria-hidden="true" /> Import
        </Link>
      </div>
      <Link href="/journals/new?today=1" className={cn(buttonVariants({ variant: "ghost" }), "w-full sm:w-auto")}>
        Open today’s journal
      </Link>
    </Card>
  );
}
