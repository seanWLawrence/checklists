import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/input";
import { Label } from "@/components/label";
import { cn } from "@/lib/cn";
import type { CreatedAtLocal } from "../journal.types";

export function SinceFilterForm({ from, to, action, className }: {
  from: CreatedAtLocal;
  to: CreatedAtLocal;
  action: (formData: FormData) => void | Promise<void>;
  className?: string;
}) {
  return (
    <form action={action} className={cn("grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]", className)}>
      <Label label="From"><Input type="date" required name="from" defaultValue={from} className="w-full min-w-0" /></Label>
      <Label label="To"><Input type="date" required name="to" defaultValue={to} className="w-full min-w-0" /></Label>
      <SubmitButton variant="primary" className="w-full sm:w-auto">Filter</SubmitButton>
    </form>
  );
}
