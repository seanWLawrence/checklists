import { Textarea as UITextarea } from "@/components/ui/textarea";
import { cn } from "@/lib/cn";

export function Textarea({ className, ...props }: React.ComponentProps<typeof UITextarea>) {
  return <UITextarea className={cn("max-w-prose field-sizing-fixed", className)} {...props} />;
}
