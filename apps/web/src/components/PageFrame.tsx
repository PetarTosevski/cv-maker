import type { ReactNode } from "react";

/** The width of a page: its content and a margin for notes. */
export function PageFrame({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[68rem]">
      {title !== undefined && <h1 className="type-title mb-2">{title}</h1>}
      {children}
    </div>
  );
}
