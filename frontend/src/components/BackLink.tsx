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
      className="-my-1 inline-flex items-center gap-0.5 py-1 text-[14px] font-semibold text-primary"
    >
      <ChevronLeftIcon className="size-4" />
      {children}
    </Link>
  );
}
