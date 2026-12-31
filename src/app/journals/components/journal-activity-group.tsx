"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { ActivityAmount, JournalCheckIn } from "../journal.types";
import { JOURNAL_ACTIVITY_AMOUNT_OPTIONS, JOURNAL_ACTIVITY_GROUPS } from "../lib/journal-check-in";

const labels = { some: "Some", medium: "Medium", aLot: "A lot" } as const;
const amounts = [
  { value: "none", label: "None" },
  ...JOURNAL_ACTIVITY_AMOUNT_OPTIONS.map((value) => ({ value, label: labels[value] })),
];

function ActivityChoice({ name, label, defaultValue }: {
  name: string;
  label: string;
  defaultValue?: ActivityAmount;
}) {
  const [selected, setSelected] = useState<string>(defaultValue ?? "none");

  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <p className="text-xs font-medium text-foreground">{label}</p>
      <ToggleGroup
        aria-label={label}
        className="w-full md:w-fit"
        value={[selected]}
        multiple={false}
        deselectable={false}
        onValueChange={(next) => {
          const value = next[0];
          if (value !== undefined && amounts.some((amount) => amount.value === value)) setSelected(value);
        }}
      >
        {amounts.map((amount) => (
          <ToggleGroupItem
            key={amount.value}
            value={amount.value}
            className={cn(
              "grow px-0.5 text-[0.6875rem] leading-tight transition-none active:not-aria-[haspopup]:translate-y-0 md:grow-0 md:px-2 md:text-xs/relaxed",
              amount.value === "none" && "aria-pressed:border-muted-foreground/50 aria-pressed:bg-secondary aria-pressed:text-secondary-foreground dark:aria-pressed:bg-secondary aria-pressed:hover:bg-secondary/80 aria-pressed:hover:text-secondary-foreground dark:aria-pressed:hover:bg-secondary/80",
            )}
          >
            {amount.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <input type="hidden" name={name} value={selected === "none" ? "" : selected} readOnly />
    </div>
  );
}

export function JournalActivityGroup({
  group,
  checkIn,
}: {
  group: (typeof JOURNAL_ACTIVITY_GROUPS)[number];
  checkIn?: JournalCheckIn;
}) {
  const values = checkIn?.[group.key] as Record<string, ActivityAmount | undefined> | undefined;

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9.5rem),1fr))] items-start gap-x-2 gap-y-2 md:grid-cols-[repeat(auto-fill,minmax(min(100%,12.5rem),1fr))] md:gap-x-3 md:gap-y-3">
      {group.fields.map((field) => (
        <ActivityChoice key={field.formName} label={field.label} name={field.formName} defaultValue={values?.[field.key]} />
      ))}
    </div>
  );
}
