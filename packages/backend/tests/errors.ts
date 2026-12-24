import { ConvexError } from "convex/values";

/** The code of an expected failure, or undefined for anything else. */
export function errorCode(error: unknown): string | undefined {
  return error instanceof ConvexError ? (error.data as { code?: string }).code : undefined;
}
