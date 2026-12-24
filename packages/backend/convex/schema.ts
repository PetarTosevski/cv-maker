import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  ...authTables,

  /** Local test backend only: sign-in codes stored instead of emailed. */
  testCodes: defineTable({ email: v.string(), code: v.string() }).index("by_email", ["email"]),
});
