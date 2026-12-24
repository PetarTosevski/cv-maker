import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { zodToConvex } from "convex-helpers/server/zod4";
import { v } from "convex/values";
import { ContactDraft, Entry, ImportProposal, Sources } from "@cv/protocol";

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
  }).index("by_owner", ["ownerId"]),

  /** The top of the CV, at most one row per account. */
  profileContacts: defineTable({
    ownerId: v.id("users"),
    schemaVersion: v.literal(1),
    contact: zodToConvex(ContactDraft),
    sources: zodToConvex(Sources),
  }).index("by_owner", ["ownerId"]),

  /**
   * An uploaded CV on its way into the profile, at most one per account. The
   * file is deleted as soon as it is read; the row goes when the user decides,
   * or after a week.
   */
  cvImports: defineTable({
    ownerId: v.id("users"),
    schemaVersion: v.literal(1),
    /** Made by the upload form, so a double click reads (and pays for) a CV once. */
    requestId: v.string(),
    state: v.union(
      v.object({ kind: v.literal("reading"), file: v.id("_storage") }),
      v.object({ kind: v.literal("failed"), code: v.string() }),
      v.object({ kind: v.literal("ready"), proposal: zodToConvex(ImportProposal) }),
    ),
  }).index("by_owner", ["ownerId"]),

  /** Local test backend only: sign-in codes stored instead of emailed. */
  testCodes: defineTable({ email: v.string(), code: v.string() }).index("by_email", ["email"]),
});
