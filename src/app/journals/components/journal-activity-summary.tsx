import { Fieldset } from "@/components/fieldset";
import { cn } from "@/lib/cn";
import type { JournalCheckIn } from "../journal.types";
import { getJournalCheckInDisplayGroups } from "../lib/journal-check-in";

const amountLabels = { some: "Some", medium: "Medium", aLot: "A lot" } as const;
const amountLevels = { some: 1, medium: 2, aLot: 3 } as const;

export function JournalActivitySummary({ checkIn }: { checkIn?: JournalCheckIn }) {
  const groups = getJournalCheckInDisplayGroups({ checkIn });

  return (
    <Fieldset appearance="plain" legend="Activities" legendClassName="sr-only">
      {groups.length === 0 ? (
        <p className="text-sm text-muted-foreground">No activities logged.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] items-start gap-x-5 gap-y-3">
          {groups.map((group) => (
            <section key={group.key} className="min-w-0 space-y-1">
              <h3 className="text-sm font-semibold text-foreground">{group.label}</h3>
              <ul className="space-y-1">
                {group.items.map((item) => (
                  <li key={item.key} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_3.25rem] items-center gap-1.5">
                    <span className="min-w-0 break-words text-xs">{item.label}</span>
                    <span aria-hidden="true" className="flex gap-0.5">
                      {[1, 2, 3].map((level) => (
                        <span key={level} className={cn(
                          "h-1.5 w-2.5 rounded-sm",
                          level <= amountLevels[item.value]
                            ? group.key === "vices" ? "bg-destructive" : "bg-primary"
                            : "bg-muted",
                        )} />
                      ))}
                    </span>
                    <span className="text-right text-xs font-medium text-muted-foreground">{amountLabels[item.value]}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Fieldset>
  );
}
