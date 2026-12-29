/** Taking everything out of the app, and deleting everything in it. */
import { CvLanguage, TargetCountry, TargetInput } from "@cv/protocol";
import { zodToConvex } from "convex-helpers/server/zod4";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { documentOf, planOf } from "./lib/cvRow";
import { backendError } from "./lib/errors";
import { userMutation, userQuery } from "./lib/functions";
import { OWNED_TABLES } from "./lib/ownedTables";
import { readProfile } from "./lib/profileRows";
import { forgetAddress } from "./lib/signInCode";

/** CVs carry a copy of the profile, so only a few fit in one answer. */
const CVS_AT_ONCE = 5;
const DELETE_AT_ONCE = 20;

/** Everything about the user except their CVs. */
export const exportProfile = userQuery({
  args: {},
  returns: v.object({
    email: v.union(v.string(), v.null()),
    contact: v.any(),
    entries: v.array(v.any()),
    photo: v.union(v.bytes(), v.null()),
    questions: v.array(v.any()),
    lineInterview: v.array(v.any()),
    unfinishedImport: v.any(),
    jobs: v.array(
      v.object({
        country: zodToConvex(TargetCountry),
        cvLanguage: zodToConvex(CvLanguage),
        input: zodToConvex(TargetInput),
        link: v.union(v.string(), v.null()),
        application: v.any(),
        brief: v.any(),
      }),
    ),
  }),
  handler: async (ctx) => {
    const mine = <T extends "profilePhotos" | "profileQuestions" | "lineInterviews" | "cvImports">(
      table: T,
    ) =>
      ctx.db
        .query(table)
        .withIndex("by_owner", (q) => q.eq("ownerId", ctx.userId as never))
        .unique() as Promise<Doc<T> | null>;
    const user = await ctx.db.get("users", ctx.userId);
    const { contact, entries } = await readProfile(ctx);
    const targets = await ctx.db
      .query("targets")
      .withIndex("by_owner", (q) => q.eq("ownerId", ctx.userId))
      .take(100);
    const imported = await mine("cvImports");
    return {
      email: user?.email ?? null,
      contact,
      entries: entries.map(({ entry }) => entry),
      photo: (await mine("profilePhotos"))?.jpeg ?? null,
      questions: (await mine("profileQuestions"))?.questions ?? [],
      lineInterview: (await mine("lineInterviews"))?.asked ?? [],
      unfinishedImport: imported?.state.kind === "ready" ? imported.state.proposal : null,
      jobs: targets.map(({ country, cvLanguage, input, link, application, state }) => ({
        country,
        cvLanguage,
        input,
        link: link ?? null,
        application: application ?? null,
        brief: state.kind === "ready" ? state.brief : null,
      })),
    };
  },
});

/** The finished CVs, a few at a time. */
export const exportCvs = userQuery({
  args: { cursor: v.union(v.string(), v.null()) },
  returns: v.object({
    cvs: v.array(
      v.object({
        job: v.string(),
        madeOn: v.string(),
        document: v.any(),
        coverLetter: v.union(v.string(), v.null()),
      }),
    ),
    cursor: v.string(),
    isDone: v.boolean(),
  }),
  handler: async (ctx, { cursor }) => {
    const page = await ctx.db
      .query("tailoredCvs")
      .withIndex("by_owner", (q) => q.eq("ownerId", ctx.userId))
      .paginate({ cursor, numItems: CVS_AT_ONCE });
    return {
      cvs: page.page.flatMap((row) => {
        const plan = planOf(row);
        if (plan === null || row.wording === null) return [];
        const document = documentOf(row, plan, row.wording);
        const letter = row.letter?.state.kind === "ready" ? row.letter.state.letter.text : null;
        return [{ job: row.brief.title, madeOn: row.madeOn, document, coverLetter: letter }];
      }),
      cursor: page.continueCursor,
      isDone: page.isDone,
    };
  },
});

/** Deletes the account at once, so nothing can be added any more, and then everything in it. */
export const remove = userMutation({
  args: { email: v.string() },
  returns: v.null(),
  handler: async (ctx, { email }) => {
    const user = await ctx.db.get("users", ctx.userId);
    if (user?.email && user.email !== email.trim().toLowerCase()) {
      throw backendError("EMAIL_DIFFERENT");
    }
    await deleteSignIn(ctx, ctx.userId, user?.email);
    await ctx.db.delete("users", ctx.userId);
    await ctx.scheduler.runAfter(0, internal.account.purge, { ownerId: ctx.userId });
    return null;
  },
});

/** Empties one batch of each table and comes back until there is nothing left. */
export const purge = internalMutation({
  args: { ownerId: v.id("users") },
  returns: v.null(),
  handler: async (ctx, { ownerId }) => {
    let found = 0;
    for (const table of OWNED_TABLES) {
      const rows = await ctx.db
        .query(table)
        .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
        // CVs are large, and one deletion may read only so much.
        .take(table === "tailoredCvs" ? CVS_AT_ONCE : DELETE_AT_ONCE);
      for (const row of rows) {
        if ("state" in row && row.state.kind === "reading" && "file" in row.state) {
          if (row.state.file) await ctx.storage.delete(row.state.file);
        }
        await ctx.db.delete(table, row._id);
      }
      found += rows.length;
    }
    if (found > 0) await ctx.scheduler.runAfter(0, internal.account.purge, { ownerId });
    return null;
  },
});

/** What Convex Auth keeps about someone: their address, sessions and codes. */
async function deleteSignIn(
  ctx: MutationCtx,
  userId: Id<"users">,
  email: string | undefined,
): Promise<void> {
  const sessions = await ctx.db
    .query("authSessions")
    .withIndex("userId", (q) => q.eq("userId", userId))
    .take(200);
  for (const { _id } of sessions) {
    const tokens = await ctx.db
      .query("authRefreshTokens")
      .withIndex("sessionId", (q) => q.eq("sessionId", _id))
      .take(200);
    for (const token of tokens) await ctx.db.delete("authRefreshTokens", token._id);
    await ctx.db.delete("authSessions", _id);
  }
  const accounts = await ctx.db
    .query("authAccounts")
    .withIndex("userIdAndProvider", (q) => q.eq("userId", userId))
    .take(20);
  for (const { _id } of accounts) {
    const codes = await ctx.db
      .query("authVerificationCodes")
      .withIndex("accountId", (q) => q.eq("accountId", _id))
      .take(20);
    for (const code of codes) await ctx.db.delete("authVerificationCodes", code._id);
    await ctx.db.delete("authAccounts", _id);
  }
  if (email === undefined) return;
  const limits = await ctx.db
    .query("authRateLimits")
    .withIndex("identifier", (q) => q.eq("identifier", email))
    .take(20);
  for (const limit of limits) await ctx.db.delete("authRateLimits", limit._id);
  await forgetAddress(ctx, email);
}
