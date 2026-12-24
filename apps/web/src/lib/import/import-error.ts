import { ConvexError } from "convex/values";
import type { Messages } from "next-intl";

export type ImportErrorKey = keyof Messages["ImportError"];

const KEYS: Record<ImportErrorKey, true> = {
  FILE_TOO_LARGE: true,
  FILE_TYPE_UNSUPPORTED: true,
  FILE_UNREADABLE: true,
  FILE_HAS_NO_TEXT: true,
  CV_TOO_LONG: true,
  CV_NOT_FOUND: true,
  IMPORT_LIMIT: true,
  AI_NOT_AVAILABLE: true,
  IMPORT_FAILED: true,
};

export function importErrorKey(code: string | undefined): ImportErrorKey {
  return code !== undefined && Object.hasOwn(KEYS, code)
    ? (code as ImportErrorKey)
    : "IMPORT_FAILED";
}

export function uploadErrorKey(error: unknown): ImportErrorKey {
  return importErrorKey(
    error instanceof ConvexError ? (error.data as { code?: string }).code : undefined,
  );
}
