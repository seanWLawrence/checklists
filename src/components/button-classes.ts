import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";

type AppVariant = "outline" | "primary" | "ghost";

export const toButtonVariant = (variant: AppVariant) =>
  variant === "primary" ? "default" : variant;

export const buttonClassName = ({
  variant = "outline",
  className,
}: {
  variant: AppVariant;
  className?: string;
}) => cn(buttonVariants({ variant: toButtonVariant(variant) }), className);
