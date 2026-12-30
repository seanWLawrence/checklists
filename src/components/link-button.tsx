import Link, { LinkProps } from "next/link";
import { buttonClassName, type ButtonSize } from "./button-classes";

type LinkButtonProps = LinkProps & {
  children: React.ReactNode;
  variant?: "outline" | "primary" | "ghost";
  className?: string;
  size?: ButtonSize;
};

export const LinkButton: React.FC<LinkButtonProps> = ({
  children,
  variant = "outline",
  className,
  size,
  prefetch = false,
  ...rest
}) => {
  return (
    <Link
      {...rest}
      prefetch={prefetch}
      className={buttonClassName({ variant, size, className })}
    >
      <span className="text-nowrap whitespace-nowrap">{children}</span>
    </Link>
  );
};
