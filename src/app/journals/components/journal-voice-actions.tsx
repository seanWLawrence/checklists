"use client";

import { useId, useRef } from "react";
import Link from "next/link";
import { Ellipsis, FileAudio, Info, Mic, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function JournalVoiceActions({ editUrl, technicalDetails }: {
  editUrl: string;
  technicalDetails?: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link href={`${editUrl}?focus=record`} className={buttonVariants({ variant: "outline" })}><Mic aria-hidden="true" /> Record</Link>
      <Link href={`${editUrl}?focus=import`} className={buttonVariants({ variant: "outline" })}><FileAudio aria-hidden="true" /> Import</Link>
      {technicalDetails && (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button ref={triggerRef} aria-label="More voice and attachment actions" type="button" variant="ghost" size="icon" />}>
              <Ellipsis aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem value="technical" onSelect={() => dialogRef.current?.showModal()}>
                <Info aria-hidden="true" /> Technical details
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onClose={() => triggerRef.current?.focus()}
            className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl overflow-auto rounded-xl bg-popover p-4 text-popover-foreground shadow-lg ring-1 ring-foreground/10 backdrop:bg-black/60 md:p-5"
          >
            <header className="mb-3 flex items-center justify-between gap-2">
              <h2 id={titleId} className="text-sm font-semibold">Technical details</h2>
              <Button type="button" aria-label="Close technical details" variant="ghost" size="icon" onClick={() => dialogRef.current?.close()}><X aria-hidden="true" /></Button>
            </header>
            <div className="space-y-3">{technicalDetails}</div>
          </dialog>
        </>
      )}
    </div>
  );
}
