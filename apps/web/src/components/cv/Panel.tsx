import { useId, type ReactNode } from "react";

/** A titled part beside the CV. */
export function Panel({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="type-heading">
        {title}
      </h2>
      {intro !== undefined && <p className="mt-1 text-sm text-ink-quiet">{intro}</p>}
      {children}
    </section>
  );
}
