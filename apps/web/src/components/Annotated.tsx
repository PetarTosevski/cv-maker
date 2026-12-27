import type { ReactNode } from "react";

/** A block with a note in the margin beside it; on small screens the note goes under it. */
export function Annotated({ note, children }: { note?: ReactNode; children: ReactNode }) {
  return (
    <div className="mt-6 grid gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,45rem)_minmax(0,20rem)]">
      <div className="min-w-0">{children}</div>
      {note && <div className="space-y-4">{note}</div>}
    </div>
  );
}

export function Note({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="border-t border-rule pt-2">
      {title !== undefined && <p className="text-sm font-semibold text-ink-quiet">{title}</p>}
      <div className="type-note">{children}</div>
    </div>
  );
}
