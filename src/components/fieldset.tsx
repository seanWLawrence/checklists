import { FieldLegend, FieldSet } from "@/components/ui/field";
import { cn } from "@/lib/cn";

export function Fieldset({
  legend,
  className,
  legendClassName,
  children,
}: React.PropsWithChildren<{
  legend: React.ReactNode;
  className?: string;
  legendClassName?: string;
}>) {
  return (
    <div className={cn("w-full min-w-0 rounded-lg border border-border bg-background p-3 text-foreground", className)}>
      <FieldSet className="w-full min-w-0 gap-2">
        <FieldLegend className={cn("mb-2 flex max-w-full flex-wrap items-center gap-2 font-semibold", legendClassName)}>
          {legend}
        </FieldLegend>
        {children}
      </FieldSet>
    </div>
  );
}
