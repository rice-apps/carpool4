import type { ReactNode } from "react";
import { BackLink } from "./BackLink";

/**
 * A whole-page message: the 404, a ride that does not exist, a ride that would
 * not load. The heading is an `h1` because this is the page when it renders.
 */
export function MessageScreen({
  title,
  back = "/",
  backLabel = "Find a ride",
  action,
  /** A failure rather than an absence: announced, not just displayed. */
  alert = false,
  children,
}: {
  title: string;
  back?: string;
  backLabel?: string;
  action?: ReactNode;
  alert?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-measure pb-8 sm:px-4">
      <div className="px-4 pt-4 sm:px-0">
        <BackLink href={back}>{backLabel}</BackLink>
      </div>
      <section
        className="px-6 pt-10 text-center"
        role={alert ? "alert" : undefined}
      >
        <h1>{title}</h1>
        <p className="mx-auto mt-1.5 max-w-sm text-pretty text-[14px] leading-snug text-t2">
          {children}
        </p>
        {action && <div className="mt-4">{action}</div>}
      </section>
    </div>
  );
}
