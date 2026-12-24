import type { CvErrorCode } from "@cv/core";
import { ConvexError } from "convex/values";

/** An expected failure, sent to the client as its code. */
export function backendError(code: CvErrorCode): ConvexError<{ code: CvErrorCode }> {
  return new ConvexError({ code });
}
