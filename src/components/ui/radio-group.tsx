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
      className={cn("grid grid-cols-4 gap-1 rounded-lg bg-muted p-1", className)}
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
        "relative flex [&_input]:sr-only min-h-8 pointer-coarse:min-h-11 min-w-0 items-center justify-center rounded-md px-0.5 py-1.5 text-center text-[0.7rem] leading-tight font-medium text-foreground outline-none transition-colors select-none sm:text-xs",
        "hover:bg-background focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
        "aria-checked:bg-primary aria-checked:text-primary-foreground aria-checked:font-semibold dark:aria-checked:bg-sidebar-primary dark:aria-checked:text-sidebar-primary-foreground",
        "data-disabled:opacity-50 data-disabled:cursor-not-allowed",
        className,
      )}
    />
  );
}
