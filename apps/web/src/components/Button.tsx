import type { ComponentProps } from "react";

const SHAPE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded border px-4 text-center font-semibold";

const LOOK = {
  primary: "border-pencil bg-pencil text-white hover:bg-pencil-dark",
  secondary: "border-pencil bg-paper text-pencil hover:bg-pencil-tint",
  danger: "border-problem bg-paper text-problem hover:bg-problem-tint",
  confirmDanger: "border-problem bg-problem text-white",
} as const;

const DISABLED =
  "disabled:border-rule-soft disabled:bg-panel disabled:text-ink-quiet has-disabled:border-rule-soft has-disabled:bg-panel has-disabled:text-ink-quiet";

/** The look of a button, for links and file choosers that have to look like one. */
export function buttonClass(look: keyof typeof LOOK = "secondary"): string {
  return `${SHAPE} ${LOOK[look]} ${DISABLED}`;
}

export function Button({
  look = "secondary",
  className = "",
  ...props
}: { look?: keyof typeof LOOK } & ComponentProps<"button">) {
  return <button type="button" className={`${buttonClass(look)} ${className}`} {...props} />;
}
