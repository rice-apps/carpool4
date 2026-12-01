import type { ReactNode } from "react";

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
    <div className="flex items-end justify-between gap-3 px-4 pt-4 sm:px-0 sm:pt-6">
      <div>
        <h1>{title}</h1>
        {children && (
          <p className="mt-1 text-[15px] leading-[22px] text-t2">
            {children}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
