import type { VariantProps } from "class-variance-authority";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export type ButtonSize = VariantProps<typeof buttonVariants>["size"];

type AppVariant = "outline" | "primary" | "ghost";

export const toButtonVariant = (variant: AppVariant) =>
  variant === "primary" ? "default" : variant;

export const buttonClassName = ({
  variant = "outline",
  className,
  size,
}: {
  variant: AppVariant;
  className?: string;
  size?: ButtonSize;
}) => cn(buttonVariants({ variant: toButtonVariant(variant), size }), className);
