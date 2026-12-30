import { FieldLegend, FieldSet } from "@/components/ui/field";
import { cn } from "@/lib/cn";

export function Fieldset({
  legend,
  className,
  legendClassName,
  appearance = "card",
  children,
}: React.PropsWithChildren<{
  legend: React.ReactNode;
  className?: string;
  legendClassName?: string;
  appearance?: "card" | "plain";
}>) {
  return (
    <div className={cn("w-full min-w-0", appearance === "card" && "rounded-lg bg-card p-3 text-card-foreground ring-1 ring-foreground/10 md:p-4", className)}>
      <FieldSet className="w-full min-w-0 gap-2">
        <FieldLegend className={cn("mb-2 flex max-w-full flex-wrap items-center gap-2 font-semibold", appearance === "plain" && "data-[variant=legend]:text-base", legendClassName)}>
          {legend}
        </FieldLegend>
        {children}
      </FieldSet>
    </div>
  );
}
