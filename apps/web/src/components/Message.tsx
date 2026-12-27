import type { ReactNode } from "react";
import { Icon } from "./Icon";

const KINDS = {
  note: { icon: "info", box: "border-field bg-panel", mark: "text-ink-quiet" },
  check: { icon: "question", box: "border-check bg-check-tint", mark: "text-check" },
  problem: { icon: "warning", box: "border-problem bg-problem-tint", mark: "text-problem" },
  done: { icon: "full", box: "border-done bg-done-tint", mark: "text-done" },
  working: { icon: "clock", box: "border-pencil bg-pencil-tint", mark: "text-pencil" },
} as const;

/** Something the user should know, with an icon so that it never depends on colour alone. */
export function Message({
  kind,
  children,
  role,
}: {
  kind: keyof typeof KINDS;
  children: ReactNode;
  role?: "status" | "alert";
}) {
  const { icon, box, mark } = KINDS[kind];
  return (
    <div role={role} className={`flex gap-3 rounded border p-4 ${box}`}>
      <Icon name={icon} className={`mt-0.5 ${mark}`} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
