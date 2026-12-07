import { Label as UILabel } from "@/components/ui/label";
import { cn } from "@/lib/cn";

export function Label({
  children,
  label,
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { label: React.ReactNode }) {
  return (
    <UILabel {...props} className={cn("w-full flex-col items-start gap-1.5 leading-normal", className)}>
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </UILabel>
  );
}
