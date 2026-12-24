import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { zodToConvex } from "convex-helpers/server/zod4";
import { v } from "convex/values";
import { ContactDraft, Entry, Sources } from "@cv/protocol";

export default defineSchema({
  ...authTables,

  /**
   * The master profile, one row per job, degree, skill and so on. Tailored CVs
   * choose from it and never change it. `schemaVersion` is for later changes of
   * shape: widen, migrate, narrow.
   */
  profileEntries: defineTable({
    ownerId: v.id("users"),
    schemaVersion: v.literal(1),
    /** Made by the form that added the entry, so a double click adds it once. */
    requestId: v.string(),
    entry: zodToConvex(Entry),
  })
    // Kept beside by_request because it returns entries in the order they were added.
    // eslint-disable-next-line @convex-dev/no-duplicate-indexes
    .index("by_owner", ["ownerId"])
    .index("by_request", ["ownerId", "requestId"]),

  /** The top of the CV, at most one row per account. */
  profileContacts: defineTable({
    ownerId: v.id("users"),
    schemaVersion: v.literal(1),
    contact: zodToConvex(ContactDraft),
    sources: zodToConvex(Sources),
  }).index("by_owner", ["ownerId"]),

  /** Local test backend only: sign-in codes stored instead of emailed. */
  testCodes: defineTable({ email: v.string(), code: v.string() }).index("by_email", ["email"]),
});
