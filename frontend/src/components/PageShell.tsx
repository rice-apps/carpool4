import type { ReactNode } from "react";

/** Padding arrives at `sm` because rows run edge-to-edge on a phone. */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-measure pb-8 sm:px-4">{children}</div>
  );
}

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
