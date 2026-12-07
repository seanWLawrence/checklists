"use client";

import { useFormStatus } from "react-dom";
import { Button } from "./button";
import { Spinner } from "./spinner";

export function SubmitButton({
  children,
  variant = "outline",
  type = "submit",
  disabled,
  ...props
}: React.ComponentProps<typeof Button>) {
  const { pending } = useFormStatus();

  return (
    <Button {...props} type={type} variant={variant} disabled={disabled || pending} aria-busy={pending || undefined}>
      {children}
      {pending && <Spinner className="animate-in fade-in text-current" />}
    </Button>
  );
}
