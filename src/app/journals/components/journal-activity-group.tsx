"use client";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { ActivityAmount, JournalCheckIn } from "../journal.types";
import { JOURNAL_ACTIVITY_AMOUNT_OPTIONS, JOURNAL_ACTIVITY_GROUPS } from "../lib/journal-check-in";

const labels = { some: "Some", medium: "Medium", aLot: "A lot" } as const;
const amounts = [
  { value: "", label: "None" },
  ...JOURNAL_ACTIVITY_AMOUNT_OPTIONS.map((value) => ({ value, label: labels[value] })),
];

export function JournalActivityGroup({
  group,
  checkIn,
}: {
  group: (typeof JOURNAL_ACTIVITY_GROUPS)[number];
  checkIn?: JournalCheckIn;
}) {
  const values = checkIn?.[group.key] as Record<string, ActivityAmount | undefined> | undefined;

  return (
    <div className="grid grid-cols-1 gap-x-5 gap-y-2.5 lg:grid-cols-2 lg:gap-y-4">
      {group.fields.map((field) => (
        <div key={field.formName} className="min-w-0 space-y-1">
          <p className="text-sm font-medium text-foreground">{field.label}</p>
          <RadioGroup name={field.formName} aria-label={field.label} defaultValue={values?.[field.key] ?? ""}>
            {amounts.map((amount) => (
              <RadioGroupItem key={amount.value} value={amount.value}>
                {amount.label}
              </RadioGroupItem>
            ))}
          </RadioGroup>
        </div>
      ))}
    </div>
  );
}
