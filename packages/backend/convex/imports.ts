/** Importing a CV: the user uploads a file, checks what was found, and accepts it. */
import { saveTypedEntry } from "@cv/core";
import { EntryDraft, ImportProposal, Story } from "@cv/protocol";
import { MINUTE, DAY, RateLimiter } from "@convex-dev/rate-limiter";
import { zodToConvex } from "convex-helpers/server/zod4";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  internalMutation,
  internalQuery,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { backendError } from "./lib/errors";
import { checkBudget } from "./lib/budget";
import { hasNoLimits } from "./lib/limits";
import { userAction, userMutation, userQuery } from "./lib/functions";
import { parseProfile } from "./lib/parse";
import { insertEntries, randomIds, saveContactRow } from "./lib/profileRows";
import { getsScriptedAnswers } from "./lib/scripted";

const MAX_BYTES = 4 * 1024 * 1024;
/** The reader gives up after four minutes, so by then something broke. */
const STUCK_AFTER = 10 * MINUTE;
const KEPT_FOR = 7 * DAY;

/** Every import costs money. */
const limiter = new RateLimiter(components.rateLimiter, {
  importPerUser: { kind: "fixed window", rate: 10, period: DAY },
  importOverall: { kind: "fixed window", rate: 200, period: DAY },
});

const publicState = v.union(
  v.object({ kind: v.literal("reading") }),
  v.object({ kind: v.literal("failed"), code: v.string() }),
  v.object({ kind: v.literal("ready"), proposal: zodToConvex(ImportProposal) }),
);

/** The import waiting for this user, if any. */
export const current = userQuery({
  args: {},
  returns: v.union(v.object({ id: v.id("cvImports"), state: publicState }), v.null()),
  handler: async (ctx) => {
    const row = await importOf(ctx, ctx.userId);
    if (row === null) return null;
    const state = row.state.kind === "reading" ? { kind: "reading" as const } : row.state;
    return { id: row._id, state };
  },
});

export const upload = userAction({
  args: { requestId: v.string(), file: v.bytes() },
  returns: v.null(),
  handler: async (ctx, { requestId, file }) => {
    if (file.byteLength > MAX_BYTES) throw backendError("FILE_TOO_LARGE");
    const storageId = await ctx.storage.store(new Blob([file]));
    const args = { ownerId: ctx.userId, requestId, from: { file: storageId } };
    try {
      await ctx.runMutation(internal.imports.start, args);
    } catch (error) {
      await ctx.storage.delete(storageId);
      throw error;
    }
    return null;
  },
});

/** The same for someone without a CV: they write about their experience instead. */
export const tell = userMutation({
  args: { requestId: v.string(), story: v.string() },
  returns: v.null(),
  handler: async (ctx, { requestId, story }) => {
    const parsed = Story.safeParse(story);
    if (!parsed.success) throw backendError("CV_TOO_LONG");
    await begin(ctx, { ownerId: ctx.userId, requestId, from: { story: parsed.data } });
    return null;
  },
});

export const start = internalMutation({
  args: {
    ownerId: v.id("users"),
    requestId: v.string(),
    from: v.object({ file: v.id("_storage") }),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    if ((await ctx.db.get("users", args.ownerId)) === null) throw backendError("NOT_SIGNED_IN");
    await begin(ctx, args);
    return null;
  },
});

async function begin(
  ctx: MutationCtx,
  {
    ownerId,
    requestId,
    from,
  }: {
    ownerId: Id<"users">;
    requestId: string;
    from: { file: Id<"_storage"> } | { story: string };
  },
): Promise<void> {
  const previous = await importOf(ctx, ownerId);
  if (previous && (previous.requestId === requestId || previous.state.kind === "reading")) {
    if ("file" in from) await ctx.storage.delete(from.file);
    return;
  }
  if (!(await hasNoLimits(ctx, ownerId))) {
    await checkBudget(ctx);
    const perUser = await limiter.limit(ctx, "importPerUser", { key: ownerId });
    if (!perUser.ok) throw backendError("IMPORT_LIMIT");
    const overall = await limiter.limit(ctx, "importOverall");
    if (!overall.ok) throw backendError("AI_NOT_AVAILABLE");
  }
  if (previous) await ctx.db.delete("cvImports", previous._id);
  const id = await ctx.db.insert("cvImports", {
    ownerId,
    schemaVersion: 1,
    requestId,
    state: { kind: "reading", ...from },
  });
  await ctx.scheduler.runAfter(0, internal.readCv.run, { id });
}

/** What the reader needs to know. Null once there is nothing left to read. */
export const toRead = internalQuery({
  args: { id: v.id("cvImports") },
  returns: v.union(
    v.object({
      file: v.optional(v.id("_storage")),
      story: v.optional(v.string()),
      scripted: v.boolean(),
    }),
    v.null(),
  ),
  handler: async (ctx, { id }) => {
    const row = await ctx.db.get("cvImports", id);
    if (row?.state.kind !== "reading") return null;
    const owner = await ctx.db.get("users", row.ownerId);
    const scripted = getsScriptedAnswers(owner?.email);
    const { file, story } = row.state;
    return { ...(file && { file }), ...(story !== undefined && { story }), scripted };
  },
});

export const finish = internalMutation({
  args: {
    id: v.id("cvImports"),
    result: v.union(
      v.object({ kind: v.literal("failed"), code: v.string() }),
      v.object({ kind: v.literal("ready"), proposal: zodToConvex(ImportProposal) }),
    ),
  },
  returns: v.null(),
  handler: async (ctx, { id, result }) => {
    const row = await ctx.db.get("cvImports", id);
    if (row?.state.kind !== "reading") return null;
    if (row.state.file) await ctx.storage.delete(row.state.file);
    await ctx.db.patch("cvImports", id, { state: result });
    return null;
  },
});

/** Puts what the user kept, with their corrections, into the profile. */
export const accept = userMutation({
  args: {
    id: v.id("cvImports"),
    contact: v.boolean(),
    /** `index` is the entry's place in the proposal. */
    entries: v.array(v.object({ index: v.number(), draft: zodToConvex(EntryDraft) })),
  },
  returns: v.null(),
  handler: async (ctx, { id, contact, entries }) => {
    const row = await ownImport(ctx, id);
    if (row.state.kind !== "ready") throw backendError("IMPORT_NOT_FOUND");
    const { proposal } = row.state;
    await insertEntries(
      ctx,
      entries.map(({ index, draft }) => {
        const proposed = proposal.entries[index];
        if (proposed === undefined) throw backendError("PROFILE_INVALID");
        // What the user corrected becomes their own words; the rest still points to the CV.
        const entry = saveTypedEntry(parseProfile(EntryDraft, draft), proposed, randomIds);
        return { requestId: `${id}:${index}`, entry };
      }),
    );
    if (contact && proposal.contact) {
      await saveContactRow(ctx, proposal.contact.details, proposal.contact.sources);
    }
    await ctx.db.delete("cvImports", id);
    return null;
  },
});

/** Forgets a finished import. */
export const discard = userMutation({
  args: { id: v.id("cvImports") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    const row = await ownImport(ctx, id);
    if (row.state.kind !== "reading") await ctx.db.delete("cvImports", id);
    return null;
  },
});

/** Ends imports that got stuck and forgets the ones nobody came back to. */
export const cleanUp = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const now = Date.now();
    const old = await ctx.db
      .query("cvImports")
      .withIndex("by_creation_time", (q) => q.lt("_creationTime", now - STUCK_AFTER))
      .take(200);
    for (const row of old) {
      if (row.state.kind === "reading") {
        if (row.state.file) await ctx.storage.delete(row.state.file);
        const state = { kind: "failed" as const, code: "IMPORT_FAILED" };
        await ctx.db.patch("cvImports", row._id, { state });
      } else if (row._creationTime < now - KEPT_FOR) {
        await ctx.db.delete("cvImports", row._id);
      }
    }
    return null;
  },
});

function importOf(ctx: Pick<QueryCtx, "db">, ownerId: Id<"users">) {
  return ctx.db
    .query("cvImports")
    .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
    .unique();
}

/** Someone else's import looks exactly like a missing one. */
async function ownImport(
  ctx: Pick<MutationCtx, "db"> & { userId: Id<"users"> },
  id: Id<"cvImports">,
): Promise<Doc<"cvImports">> {
  const row = await ctx.db.get("cvImports", id);
  if (row?.ownerId !== ctx.userId) throw backendError("IMPORT_NOT_FOUND");
  return row;
}
