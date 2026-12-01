import type { ComponentProps } from "react";

import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

/* The brand kit's pill: fully rounded, generous height, bold label. */
const base =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border transition-[background-color,border-color,color] duration-150 disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4";

const variants = {
  default:
    "border-primary bg-primary font-bold text-primary-foreground hover:border-primary-strong hover:bg-primary-strong",
  outline:
    "border-primary bg-card font-bold text-primary hover:bg-fill",
  quiet: "border-edge bg-card font-normal text-t2 hover:bg-fill hover:text-t1",
  destructive:
    "border-destructive bg-destructive font-bold text-white hover:border-destructive-strong hover:bg-destructive-strong",
} as const;

const sizes = {
  sm: "h-9 px-4 text-[14px]",
  default: "h-10 px-5 text-[15px]",
  lg: "h-11 px-6 text-[16px]",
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
