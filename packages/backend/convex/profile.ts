/** The signed-in user's master profile. */
import { saveTypedEntry, type IdGenerator } from "@cv/core";
import { ContactDraft, Entry, EntryDraft } from "@cv/protocol";
import { zodToConvex } from "convex-helpers/server/zod4";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { backendError } from "./lib/errors";
import { userMutation, userQuery } from "./lib/functions";
import { parseProfile } from "./lib/parse";

/** Far above any real career; it keeps reading a profile cheap. */
const MAX_ENTRIES = 300;

const randomIds: IdGenerator = { next: () => crypto.randomUUID() };

export const get = userQuery({
  args: {},
  returns: v.object({
    contact: v.union(zodToConvex(ContactDraft), v.null()),
    entries: v.array(v.object({ id: v.id("profileEntries"), entry: zodToConvex(Entry) })),
  }),
  handler: async (ctx) => {
    const contact = await ctx.db
      .query("profileContacts")
      .withIndex("by_owner", (q) => q.eq("ownerId", ctx.userId))
      .unique();
    const rows = await ctx.db
      .query("profileEntries")
      .withIndex("by_owner", (q) => q.eq("ownerId", ctx.userId))
      .take(MAX_ENTRIES);
    return {
      contact: contact?.contact ?? null,
      entries: rows.map((row) => ({ id: row._id, entry: row.entry })),
    };
  },
});

export const saveContact = userMutation({
  args: { contact: zodToConvex(ContactDraft) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const contact = parseProfile(ContactDraft, args.contact);
    const existing = await ctx.db
      .query("profileContacts")
      .withIndex("by_owner", (q) => q.eq("ownerId", ctx.userId))
      .unique();
    const row = {
      ownerId: ctx.userId,
      schemaVersion: 1 as const,
      contact,
      sources: [{ kind: "typed" as const }],
    };
    if (existing) await ctx.db.replace("profileContacts", existing._id, row);
    else await ctx.db.insert("profileContacts", row);
    return null;
  },
});

export const addEntry = userMutation({
  args: { requestId: v.string(), draft: zodToConvex(EntryDraft) },
  returns: v.id("profileEntries"),
  handler: async (ctx, { requestId, draft }) => {
    const already = await ctx.db
      .query("profileEntries")
      .withIndex("by_request", (q) => q.eq("ownerId", ctx.userId).eq("requestId", requestId))
      .unique();
    if (already) return already._id;
    const rows = await ctx.db
      .query("profileEntries")
      .withIndex("by_owner", (q) => q.eq("ownerId", ctx.userId))
      .take(MAX_ENTRIES);
    if (rows.length === MAX_ENTRIES) throw backendError("PROFILE_FULL");
    return await ctx.db.insert("profileEntries", {
      ownerId: ctx.userId,
      schemaVersion: 1,
      requestId,
      entry: saveTypedEntry(parseProfile(EntryDraft, draft), null, randomIds),
    });
  },
});

export const updateEntry = userMutation({
  args: { id: v.id("profileEntries"), draft: zodToConvex(EntryDraft) },
  returns: v.null(),
  handler: async (ctx, { id, draft }) => {
    const row = await ownEntry(ctx, id);
    const entry = saveTypedEntry(parseProfile(EntryDraft, draft), row.entry, randomIds);
    await ctx.db.patch("profileEntries", id, { entry });
    return null;
  },
});

export const deleteEntry = userMutation({
  args: { id: v.id("profileEntries") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    await ownEntry(ctx, id);
    await ctx.db.delete("profileEntries", id);
    return null;
  },
});

/** Someone else's entry looks exactly like a missing one. */
async function ownEntry(
  ctx: Pick<MutationCtx, "db"> & { userId: Id<"users"> },
  id: Id<"profileEntries">,
): Promise<Doc<"profileEntries">> {
  const row = await ctx.db.get("profileEntries", id);
  if (row?.ownerId !== ctx.userId) throw backendError("ENTRY_NOT_FOUND");
  return row;
}
