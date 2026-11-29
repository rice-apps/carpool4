import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeftIcon } from "./icons";

/** The way back, in the same place and style on every screen that has one. */
export function BackLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="-my-1 inline-flex items-center gap-0.5 py-1 text-[14px] font-semibold text-primary"
    >
      <ChevronLeftIcon className="size-4" />
      {children}
    </Link>
  );
}
