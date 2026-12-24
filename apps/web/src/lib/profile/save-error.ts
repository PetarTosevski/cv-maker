import { ConvexError } from "convex/values";
import type { Messages } from "next-intl";

export type ProblemKey = keyof Messages["Problem"];

/** The message for a save the backend refused. */
export function saveErrorKey(error: unknown): ProblemKey {
  if (error instanceof ConvexError) {
    const { code } = error.data as { code?: string };
    if (code === "PROFILE_FULL" || code === "ENTRY_NOT_FOUND") return code;
  }
  return "NOT_SAVED";
}
