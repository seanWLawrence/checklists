"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

const levels = [1, 2, 3, 4, 5] as const;

function RatingDot({ filled }: { filled: boolean }) {
  return (
    <span
      aria-hidden="true"
      data-filled={filled}
      className={cn(
        "inline-block size-3.5 shrink-0 rounded-sm ring-1",
        filled ? "bg-primary ring-primary" : "bg-muted ring-border",
      )}
    />
  );
}

export function JournalRatingInput({ label, name, defaultValue }: {
  label: string;
  name: string;
  defaultValue: number;
}) {
  const [selected, setSelected] = useState(defaultValue);

  return (
    <fieldset className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 md:justify-start md:gap-x-3">
      <legend className="sr-only">{label}</legend>
      <span aria-hidden="true" className="text-xs font-medium text-foreground">{label}</span>
      <div className="flex shrink-0 items-center">
        {levels.map((level) => (
          <label
            key={level}
            className="relative flex size-8 cursor-pointer items-center justify-center rounded-md outline-none transition-colors hover:bg-muted/50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring pointer-coarse:h-11 pointer-coarse:w-10"
          >
            <input
              type="radio"
              name={name}
              value={level}
              aria-label={`${level} of 5`}
              required
              className="sr-only"
              checked={selected === level}
              onChange={() => setSelected(level)}
            />
            <RatingDot filled={level <= selected} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function JournalRatingDisplay({ label, value }: { label: string; value?: number }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 text-xs md:justify-start md:gap-3">
      <span className="font-medium text-foreground">{label}</span>
      {value === undefined ? <span className="text-muted-foreground">Not rated</span> : (
        <span role="img" aria-label={`${label}: ${value} of 5`} className="flex shrink-0 items-center gap-2 py-2">
          {levels.map((level) => <RatingDot key={level} filled={level <= value} />)}
        </span>
      )}
    </div>
  );
}
