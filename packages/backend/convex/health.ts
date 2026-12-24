import { v } from "convex/values";
import { internalQuery } from "./_generated/server";

/** Shows that functions deploy and run. Internal, so nobody outside can call it. */
export const check = internalQuery({
  args: {},
  returns: v.literal("ok"),
  handler: () => "ok" as const,
});
