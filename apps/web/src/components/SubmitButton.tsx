import type { ReactNode } from "react";
import { Button } from "./Button";

export function SubmitButton({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <Button type="submit" look="primary" disabled={busy} className="mt-5">
      {children}
    </Button>
  );
}
