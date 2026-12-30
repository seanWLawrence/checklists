"use client";

import { Radio, RadioGroup as RadioGroupPrimitive } from "@ui-sdk/react/radio";
import { cn } from "@/lib/cn";
import { buttonVariants } from "@/components/ui/button";

export function RadioGroup({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive<string>>) {
  return (
    <RadioGroupPrimitive<string>
      {...props}
      data-slot="radio-group"
      className={cn("relative isolate inline-flex w-fit max-w-full items-center [&_input[type=radio]]:sr-only", className)}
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
        buttonVariants({ variant: "outline" }),
        "relative min-w-0 shrink rounded-none first-of-type:rounded-l-md last-of-type:rounded-r-md not-first-of-type:-ml-px focus-visible:z-20",
        "aria-checked:z-10 aria-checked:border-primary aria-checked:bg-primary aria-checked:text-primary-foreground aria-checked:hover:bg-primary/80 aria-checked:hover:text-primary-foreground",
        "data-disabled:opacity-50 data-disabled:cursor-not-allowed",
        className,
      )}
    />
  );
}
