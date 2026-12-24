import type { ComponentProps } from "react";

/** A button that looks like a link, for the less important actions. */
export function TextButton(props: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className="min-h-11 text-accent underline-offset-4 hover:underline"
      {...props}
    />
  );
}
