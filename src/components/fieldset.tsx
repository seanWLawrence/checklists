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
    <FieldSet className={cn("w-full min-w-0 gap-2 rounded-lg border border-border bg-card px-3 pb-3 text-card-foreground", className)}>
      <FieldLegend className={cn("mb-1 flex max-w-full items-center gap-2 px-1", legendClassName)}>
        {legend}
      </FieldLegend>
      {children}
    </FieldSet>
  );
}
