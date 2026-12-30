"use client";

import {
  Menu,
  MenuTrigger,
  MenuContent,
  MenuItem,
} from "@ui-sdk/react/menu";
import { cn } from "@/lib/cn";

const DropdownMenu = Menu;
const DropdownMenuTrigger = MenuTrigger;

function DropdownMenuContent({
  align = "end", sideOffset = 4, className, ...props
}: React.ComponentProps<typeof MenuContent>) {
  return (
    <MenuContent
      {...props}
      align={align}
      sideOffset={sideOffset}
      className={cn(
        "min-w-32 max-w-[calc(100vw-1rem)] rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none",
        "motion-safe:data-open:animate-in motion-safe:data-open:fade-in-0 motion-safe:data-open:duration-100",
        className,
      )}
    />
  );
}

function DropdownMenuItem({
  className, destructive, ...props
}: React.ComponentProps<typeof MenuItem>) {
  return (
    <MenuItem
      {...props}
      destructive={destructive}
      className={cn(
        "flex min-h-7 pointer-coarse:min-h-9 cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium outline-none",
        "data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
        destructive && "text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive",
        className,
      )}
    />
  );
}

export { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem };
