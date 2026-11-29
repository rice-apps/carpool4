import type { ComponentProps } from "react";

import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

/**
 * The one button: every pressable control in the product goes through it.
 *
 * No focus style here on purpose. `:focus-visible` in globals.css already
 * draws a moss outline on everything, and a ring here would be a second
 * treatment layered on top of it.
 */
const base =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md font-bold transition-[background-color,border-color] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4";

const variants = {
  default: "bg-primary text-primary-foreground hover:bg-primary-strong",
  outline: "border border-primary bg-card text-primary hover:bg-brand-soft",
  /* A real alternative, not a second call to action: used beside a primary one
     for Cancel, Sign out, Leave. */
  quiet: "text-t2 hover:bg-fill hover:text-t1",
  destructive: "bg-destructive text-white hover:bg-destructive-strong",
} as const;

const sizes = {
  sm: "px-3 py-1.5 text-[13px]",
  default: "px-4 py-2.5 text-[14px]",
  lg: "px-4 py-3 text-[15px]",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
}) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    />
  );
}

export { Button };
