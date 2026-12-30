"use client";

import {
  Slider as SliderPrimitive,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@ui-sdk/react/slider";
import { cn } from "@/lib/cn";

type SliderProps = Omit<React.ComponentProps<typeof SliderPrimitive<number>>, "min" | "max" | "step" | "children"> & {
  label: string;
};

// Journal ratings are five discrete positions. The CSS positions also work
// on the first paint when the production CSP disallows SSR inline styles.
const positions: Record<number, { fill: string; thumb: string }> = {
  1: { fill: "w-0", thumb: "start-[-50%] end-[50%]" },
  2: { fill: "w-1/4", thumb: "start-[-25%] end-[25%]" },
  3: { fill: "w-1/2", thumb: "start-0 end-0" },
  4: { fill: "w-3/4", thumb: "start-[25%] end-[-25%]" },
  5: { fill: "w-full", thumb: "start-[50%] end-[-50%]" },
};

export function Slider({ label, className, readOnly, ...props }: SliderProps) {
  return (
    <SliderPrimitive<number>
      {...props}
      min={1}
      max={5}
      step={1}
      readOnly={readOnly}
      data-slot="slider"
      className={cn("w-full min-w-0 space-y-1", className)}
    >
      {(state) => {
        const position = positions[Number(state.value)] ?? positions[3];
        return (
          <>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">{label}</span>
              <span className="inline-flex shrink-0 items-baseline gap-0.5 rounded-md bg-muted px-2 py-0.5 text-muted-foreground tabular-nums">
                <SliderValue className="font-semibold text-foreground" />
                <span>/5</span>
              </span>
            </div>
            <SliderControl
              className={cn(
                "flex h-7 w-full touch-none items-center px-2 select-none pointer-coarse:h-9",
                readOnly ? "cursor-default" : "cursor-pointer",
              )}
            >
              <SliderTrack className="relative h-1.5 w-full rounded-full bg-muted ring-1 ring-border">
                <SliderIndicator className={cn("absolute inset-y-0 start-0 h-full rounded-full bg-primary dark:bg-sidebar-primary", position.fill)} />
                <SliderThumb
                  aria-label={label}
                  className={cn(
                    "absolute top-1/2 mx-auto size-4 -translate-y-1/2 shrink-0 justify-self-center rounded-full border-2 border-primary bg-background shadow-xs outline-none dark:border-sidebar-primary has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring/40 data-[dragging]:ring-4 data-[dragging]:ring-ring/30 [&>input]:sr-only",
                    position.thumb,
                  )}
                />
              </SliderTrack>
            </SliderControl>
          </>
        );
      }}
    </SliderPrimitive>
  );
}
