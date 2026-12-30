"use client";

import { Radio, RadioGroup as RadioGroupPrimitive } from "@ui-sdk/react/radio";
import { cn } from "@/lib/cn";

export function RadioGroup({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive<string>>) {
  return (
    <RadioGroupPrimitive<string>
      {...props}
      data-slot="radio-group"
      className={cn("relative grid w-fit max-w-full grid-cols-[repeat(4,auto)] gap-0.5 rounded-lg bg-muted p-0.5 [&_input[type=radio]]:sr-only", className)}
    />
  );
}

export function RadioGroupItem({
  className,
  ...props
}: React.ComponentProps<typeof Radio>) {
  return (
    <Radio
      {...props}
      data-slot="radio-group-item"
      className={cn(
        "relative flex min-h-7 pointer-coarse:min-h-9 min-w-0 items-center justify-center rounded-md px-2 text-center text-xs/relaxed font-medium text-foreground outline-none transition-colors select-none",
        "hover:bg-background focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
        "aria-checked:bg-primary aria-checked:text-primary-foreground",
        "data-disabled:opacity-50 data-disabled:cursor-not-allowed",
        className,
      )}
    />
  );
}
