import { useState } from "react";
import { saveErrorKey, type ProblemKey } from "./save-error";

/**
 * Runs one save at a time and keeps what went wrong, for the form to show. With
 * `reuse` the form stays open for another save; otherwise saving closes it.
 */
export function useSave(onDone: () => void, { reuse = false } = {}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ProblemKey | null>(null);

  async function save(action: () => Promise<unknown>): Promise<void> {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action();
      onDone();
      if (reuse) setBusy(false);
    } catch (cause) {
      setError(saveErrorKey(cause));
      setBusy(false);
    }
  }

  return { busy, error, save };
}
