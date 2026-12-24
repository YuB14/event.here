import Link from "next/link";
import type { ComponentProps } from "react";

const variants = {
  accent: "bg-accent text-on-accent",
  dark: "bg-stage text-white",
  yellow: "bg-yellow text-stage",
  outline: "border-2 border-current",
  danger: "bg-danger text-bg",
};

const sizes = {
  regular: "min-h-12 px-5",
  small: "min-h-11 px-4",
};

type ButtonStyle = { variant?: keyof typeof variants; size?: keyof typeof sizes };

export function buttonClass({ variant = "accent", size = "regular" }: ButtonStyle = {}) {
  return `inline-flex cursor-pointer items-center justify-center rounded-control py-2 text-center font-semibold transition-transform duration-150 active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-60 motion-safe:enabled:hover:-translate-y-0.5 motion-safe:[a&]:hover:-translate-y-0.5 ${variants[variant]} ${sizes[size]}`;
}

type ButtonLinkProps = ComponentProps<typeof Link> & ButtonStyle;

export function ButtonLink({
  variant,
  size,
  className = "",
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      {...props}
      className={`${buttonClass({ variant, size })} ${className}`}
    />
  );
}
