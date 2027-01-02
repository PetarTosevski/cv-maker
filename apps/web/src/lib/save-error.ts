import { ConvexError } from "convex/values";
import type { Messages } from "next-intl";

export type ProblemKey = keyof Messages["Problem"];

const KEYS: Partial<Record<string, ProblemKey>> = {
  PROFILE_FULL: "PROFILE_FULL",
  ENTRY_NOT_FOUND: "ENTRY_NOT_FOUND",
  TARGETS_FULL: "TARGETS_FULL",
  JOB_SEARCH_LIMIT: "JOB_SEARCH_LIMIT",
  JOB_SEARCH_BUSY: "JOB_SEARCH_BUSY",
  JOB_SEARCH_USED_UP: "JOB_SEARCH_USED_UP",
  JOB_SEARCH_NOT_COVERED: "JOB_SEARCH_NOT_COVERED",
  JOB_SEARCH_FAILED: "JOB_SEARCH_FAILED",
  EMAIL_DIFFERENT: "EMAIL_DIFFERENT",
  PHOTO_INVALID: "PHOTO_INVALID",
  TARGET_LIMIT: "TARGET_LIMIT",
  LINK_INVALID: "LINK_INVALID",
  LINK_NOT_ALLOWED: "LINK_NOT_ALLOWED",
  LINK_NOT_READABLE: "LINK_NOT_READABLE",
  LINK_LIMIT: "LINK_LIMIT",
  TARGET_NOT_FOUND: "TARGET_NOT_FOUND",
  AI_NOT_AVAILABLE: "AI_NOT_AVAILABLE",
  TAILOR_LIMIT: "TAILOR_LIMIT",
  LETTER_LIMIT: "LETTER_LIMIT",
  QUESTIONS_LIMIT: "QUESTIONS_LIMIT",
  QUESTION_NOT_FOUND: "QUESTION_NOT_FOUND",
  NOTHING_TO_ASK: "NOTHING_TO_ASK",
  CV_TOO_LONG: "CV_TOO_LONG",
  IMPORT_LIMIT: "IMPORT_LIMIT",
  PROFILE_EMPTY: "PROFILE_EMPTY",
  TAILORED_NOT_FOUND: "TAILORED_NOT_FOUND",
};

/** The message for a save the backend refused. */
export function saveErrorKey(error: unknown): ProblemKey {
  if (error instanceof ConvexError) {
    const { code } = error.data as { code?: string };
    if (code !== undefined) return KEYS[code] ?? "NOT_SAVED";
  }
  return "NOT_SAVED";
}
