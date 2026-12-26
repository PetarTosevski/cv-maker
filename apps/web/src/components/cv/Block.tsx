import { useId, type ReactNode } from "react";

/** A titled part of the CV page. */
export function Block({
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
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="text-xl font-semibold">
        {title}
      </h2>
      {intro !== undefined && <p className="mt-2 max-w-prose text-muted">{intro}</p>}
      {children}
    </section>
  );
}
