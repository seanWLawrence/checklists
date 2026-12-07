"use client";

import { Button as UIButton } from "@/components/ui/button";
import { toButtonVariant } from "./button-classes";

export function Button({
  variant = "outline",
  type = "button",
  ...props
}: Omit<React.ComponentProps<typeof UIButton>, "variant" | "render" | "children"> & {
  children?: React.ReactNode;
  variant?: "outline" | "primary" | "ghost";
}) {
  return <UIButton type={type} variant={toButtonVariant(variant)} {...props} />;
}
