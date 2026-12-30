"use client";

import { useState } from "react";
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
    <div className="grid min-w-0 grid-cols-1 items-center gap-1 @min-[22rem]/activity-group:grid-cols-[minmax(0,1fr)_auto] @min-[22rem]/activity-group:gap-2">
      <p className="text-xs font-medium text-foreground">{label}</p>
      <ToggleGroup
        aria-label={label}
        value={[selected]}
        multiple={false}
        deselectable={false}
        onValueChange={(next) => {
          const value = next[0];
          if (value !== undefined && amounts.some((amount) => amount.value === value)) setSelected(value);
        }}
      >
        {amounts.map((amount) => (
          <ToggleGroupItem key={amount.value} value={amount.value}>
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
    <div className="grid max-w-lg grid-cols-1 gap-2">
      {group.fields.map((field) => (
        <ActivityChoice key={field.formName} label={field.label} name={field.formName} defaultValue={values?.[field.key]} />
      ))}
    </div>
  );
}
