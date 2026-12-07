"use client";

import { startTransition, useState } from "react";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/cn";
import { MenuButtonIcon } from "./icons/menu-button-icon";
import { Button } from "./button";

export function MenuButton({
  menu,
  children,
  variant = "ghost",
  icon = <MenuButtonIcon />,
  className,
  ...props
}: React.ComponentProps<typeof Button> & {
  menu: React.ReactNode;
  icon?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const label = props["aria-label"] ?? "More options";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button {...props} variant={variant} type="button" className={cn("px-1.5", className)} aria-label={children ? props["aria-label"] : label} />}>
        {children}
        {icon}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-max max-w-[calc(100vw-1rem)] gap-0 p-2"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("button, a[href]")) {
            startTransition(() => setOpen(false));
          }
        }}
      >
        <PopoverTitle className="sr-only">{label}</PopoverTitle>
        {menu}
      </PopoverContent>
    </Popover>
  );
}
