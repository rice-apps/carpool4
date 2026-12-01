import type { ReactNode } from "react";

import Link from "next/link";

import { ChevronLeftIcon } from "@/components/icons";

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
      className="-mx-1 -my-1 inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-[14px] text-t1 transition-colors hover:text-accent"
    >
      <ChevronLeftIcon className="size-3.5" />
      {children}
    </Link>
  );
}
