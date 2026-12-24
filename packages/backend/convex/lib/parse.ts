import type { z } from "zod";
import { backendError } from "./errors";

/** Checks what Convex's validators can't: lengths, formats and dates in order. */
export function parseProfile<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) throw backendError("PROFILE_INVALID");
  return result.data;
}
