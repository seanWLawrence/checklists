"use client";

import { Toggle, ToggleGroup as ToggleGroupPrimitive } from "@ui-sdk/react/toggle";
import { cn } from "@/lib/cn";
import { buttonVariants } from "@/components/ui/button";

export function ToggleGroup({
  className,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive<string>>) {
  return (
    <ToggleGroupPrimitive<string>
      {...props}
      data-slot="toggle-group"
      className={cn("relative isolate inline-flex w-fit max-w-full items-center", className)}
    />
  );
}

export function ToggleGroupItem({
  className,
  ...props
}: React.ComponentProps<typeof Toggle>) {
  return (
    <Toggle
      {...props}
      data-slot="toggle-group-item"
      className={cn(
        buttonVariants({ variant: "outline" }),
        "relative min-w-0 shrink rounded-none first:rounded-l-md last:rounded-r-md not-first:-ml-px focus-visible:z-20",
        "aria-pressed:z-10 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground dark:aria-pressed:bg-primary aria-pressed:hover:bg-primary/80 aria-pressed:hover:text-primary-foreground dark:aria-pressed:hover:bg-primary/80",
        "data-disabled:opacity-50 data-disabled:cursor-not-allowed",
        className,
      )}
    />
  );
}
