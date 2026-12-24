import Link from "next/link";
import type { ComponentProps } from "react";

const variants = {
  accent: "bg-accent text-on-accent",
  dark: "bg-stage text-white",
  yellow: "bg-yellow text-stage",
  outline: "border-2 border-current",
};

const sizes = {
  regular: "min-h-12 px-5",
  small: "min-h-11 px-4",
};

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

export function ButtonLink({
  variant = "accent",
  size = "regular",
  className = "",
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      {...props}
      className={`inline-flex items-center justify-center rounded-control py-2 font-semibold transition-transform duration-150 active:scale-[.97] motion-safe:hover:-translate-y-0.5 ${variants[variant]} ${sizes[size]} ${className}`}
    />
  );
}
