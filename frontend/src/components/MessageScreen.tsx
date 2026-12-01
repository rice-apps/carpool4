import type { ReactNode } from "react";

import { BackLink } from "@/components/BackLink";
import { PageShell } from "@/components/PageShell";

export function MessageScreen({
  title,
  back = "/",
  backLabel = "Find a ride",
  action,
  alert = false,
  children,
}: {
  title: string;
  back?: string;
  backLabel?: string;
  action?: ReactNode;
  alert?: boolean;
  children?: ReactNode;
}) {
  return (
    <PageShell>
      <div className="px-4 pt-6 sm:px-0">
        <BackLink href={back}>{backLabel}</BackLink>
      </div>
      <section
        className="px-6 pt-12 text-center"
        role={alert ? "alert" : undefined}
      >
        <h1>{title}</h1>
        {children && (
          <p className="mx-auto mt-2 max-w-sm text-pretty text-[16px] font-light leading-6 text-t2">
            {children}
          </p>
        )}
        {action && <div className="mt-6">{action}</div>}
      </section>
    </PageShell>
  );
}
