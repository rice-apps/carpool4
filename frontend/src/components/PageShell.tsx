import type { ReactNode } from "react";

/**
 * The one page measure. Rows run edge-to-edge on a phone and sit inside the
 * measure from the breakpoint up, so the horizontal padding arrives at `sm`
 * rather than at the outer edge.
 */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-measure pb-8 sm:px-4">{children}</div>
  );
}

/**
 * A page's title and its one-line explanation. The header block carries the
 * page's own padding because the cards below it run to the edge on a phone.
 */
export function PageHeading({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-3 px-4 pt-4 sm:px-0">
      <div>
        <h1>{title}</h1>
        {children && <p className="mt-0.5 text-[14px] text-t2">{children}</p>}
      </div>
      {action}
    </div>
  );
}
