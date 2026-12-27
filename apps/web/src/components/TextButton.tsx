import type { ComponentProps } from "react";

/** How a link looks, wherever it stands alone. */
export const LINK =
  "inline-flex min-h-11 items-center text-pencil underline underline-offset-4 hover:text-pencil-dark";

/** A button that looks like a link, for the less important actions. */
export function TextButton(props: ComponentProps<"button">) {
  return (
    <button type="button" className={`${LINK} font-semibold disabled:text-ink-quiet`} {...props} />
  );
}
