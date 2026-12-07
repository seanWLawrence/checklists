import { Input as UIInput } from "@/components/ui/input";
import { cn } from "@/lib/cn";

export function Input({ className, ...props }: React.ComponentProps<typeof UIInput>) {
  return <UIInput className={cn("max-w-prose", className)} {...props} />;
}
