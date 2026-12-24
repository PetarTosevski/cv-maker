import type { ReactNode } from "react";

export function SubmitButton({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="mt-5 min-h-11 rounded bg-accent px-5 font-medium text-white disabled:opacity-70"
    >
      {children}
    </button>
  );
}
