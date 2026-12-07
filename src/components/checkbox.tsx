"use client";

import { useId, useState } from "react";
import { Checkbox as UICheckbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/cn";

export function Checkbox({
  children,
  note,
  name,
  defaultChecked = false,
  checked: controlled,
  onCheckedChange,
}: React.PropsWithChildren<{
  note?: string;
  name?: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}>) {
  const [uncontrolled, setUncontrolled] = useState(defaultChecked);
  const id = useId();
  const checked = controlled ?? uncontrolled;

  return (
    <label className="flex cursor-pointer items-start gap-2 rounded-md p-1 text-sm">
      <UICheckbox
        id={id}
        name={name}
        value="on"
        checked={checked}
        onCheckedChange={(value) => {
          const next = value === true;
          setUncontrolled(next);
          onCheckedChange?.(next);
        }}
        className="mt-0.5"
      />
      <div className="min-w-0 flex-1">
        <div className={cn("text-left", checked && "line-through decoration-2")}>{children}</div>
        {note && <span className={cn("text-xs text-muted-foreground", checked && "line-through")}>{note}</span>}
      </div>
    </label>
  );
}
