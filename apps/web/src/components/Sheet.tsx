import type { ReactNode } from "react";

const SHEET = "border border-rule-soft bg-paper p-4 sm:p-6";

/** A titled white sheet on the desk. */
export function Sheet({
  id,
  title,
  action,
  children,
}: {
  id: string;
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-4 ${SHEET}`}>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4">
        <h2 id={`${id}-title`} className="type-heading">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
