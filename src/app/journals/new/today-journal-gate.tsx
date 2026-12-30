"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/button";
import { journalExistsAction } from "../actions/journal-exists.action";
import { CreatedAtLocal } from "../journal.types";
import type { JournalEntryFocus } from "../lib/journal-entry-focus";

export function TodayJournalGate({ children, focus }: { children: React.ReactNode; focus?: JournalEntryFocus }) {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "new" | "error">("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const today = CreatedAtLocal.decode(new Date()).extract();
    void journalExistsAction(today).then((exists) => {
      if (cancelled) return;
      if (exists) router.replace(`/journals/${today}/edit${focus ? `?focus=${focus}` : ""}`);
      else setStatus("new");
    }).catch(() => {
      if (!cancelled) setStatus("error");
    });
    return () => { cancelled = true; };
  }, [router, attempt, focus]);

  if (status === "new") return children;
  return (
    <div className="space-y-3 py-3">
      <h1 className="text-xl font-semibold">Today’s journal</h1>
      {status === "checking" ? <p role="status">Opening today’s journal…</p> : (
        <>
          <p role="alert">Couldn’t check for today’s entry. Try again when you’re online.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => { setStatus("checking"); setAttempt((value) => value + 1); }}>Retry</Button>
            <Link href="/journals/entries" className="underline">Back to entries</Link>
          </div>
        </>
      )}
    </div>
  );
}
