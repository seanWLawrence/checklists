import { Mic } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export function TodayJournalCard() {
  return (
    <Card className="relative w-full max-w-prose items-start gap-3 bg-[var(--mobile-accent-bg)] px-4 text-foreground ring-0">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-background text-[var(--mobile-accent-fg)]">
          <Mic aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2 className="text-base font-semibold">Today’s journal</h2>
          <p className="text-sm text-muted-foreground">Record a thought or write a quick check-in.</p>
        </div>
      </div>
      <Link href="/journals/new?today=1" className={cn(buttonVariants({ size: "lg" }), "h-11 w-full sm:w-auto")}>
        Open today’s journal
      </Link>
    </Card>
  );
}
