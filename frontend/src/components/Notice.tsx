import type { ReactNode } from "react";

/** An `h2` because the page already has a heading; `MessageScreen` is the whole-page relative. */
export function Notice({
  title,
  children,
  action,
  alert = false,
}: {
  title: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  alert?: boolean;
}) {
  return (
    <section
      className="px-6 pt-10 text-center"
      role={alert ? "alert" : undefined}
    >
      <h2>{title}</h2>
      <p className="mx-auto mt-1.5 max-w-sm text-pretty text-[14px] leading-snug text-t2">
        {children}
      </p>
      {action && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {action}
        </div>
      )}
    </section>
  );
}
