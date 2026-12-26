/** Writing to the profile tables, shared by typing entries in and importing a CV. */
import type { IdGenerator } from "@cv/core";
import type { ContactDraft, Entry, Source } from "@cv/protocol";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { backendError } from "./errors";

/** Far above any real career; it keeps reading a profile cheap. */
const MAX_ENTRIES = 300;

export const randomIds: IdGenerator = { next: () => crypto.randomUUID() };

type OwnerCtx = Pick<MutationCtx, "db"> & { userId: Id<"users"> };

/** Adds all of them or none. One whose `requestId` was used before is not added again. */
export async function insertEntries(
  ctx: OwnerCtx,
  items: { requestId: string; entry: Entry }[],
): Promise<Id<"profileEntries">[]> {
  const existing = await ctx.db
    .query("profileEntries")
    .withIndex("by_owner", (q) => q.eq("ownerId", ctx.userId))
    .take(MAX_ENTRIES);
  const byRequest = new Map(existing.map((row) => [row.requestId, row._id]));
  const fresh = items.filter(({ requestId }) => !byRequest.has(requestId));
  if (existing.length + fresh.length > MAX_ENTRIES) throw backendError("PROFILE_FULL");
  for (const { requestId, entry } of fresh) {
    const row = { ownerId: ctx.userId, schemaVersion: 1 as const, requestId, entry };
    byRequest.set(requestId, await ctx.db.insert("profileEntries", row));
  }
  return items.flatMap(({ requestId }) => byRequest.get(requestId) ?? []);
}

export async function saveContactRow(
  ctx: OwnerCtx,
  contact: ContactDraft,
  sources: Source[],
): Promise<void> {
  const existing = await ctx.db
    .query("profileContacts")
    .withIndex("by_owner", (q) => q.eq("ownerId", ctx.userId))
    .unique();
  const row = { ownerId: ctx.userId, schemaVersion: 1 as const, contact, sources };
  if (existing) await ctx.db.replace("profileContacts", existing._id, row);
  else await ctx.db.insert("profileContacts", row);
}

export async function readProfile(ctx: Pick<QueryCtx, "db"> & { userId: Id<"users"> }) {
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
}
