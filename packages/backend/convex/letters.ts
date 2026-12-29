/** The cover letter that goes with a CV: written on request, then the user's to change. */
import { editLetter, type CvErrorCode } from "@cv/core";
import { CoverLetter, CvLanguage, LetterText } from "@cv/protocol";
import { DAY, MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { zodToConvex } from "convex-helpers/server/zod4";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, type MutationCtx } from "./_generated/server";
import { backendError } from "./lib/errors";
import { userMutation, userQuery } from "./lib/functions";
import { checkBudget } from "./lib/budget";
import { hasNoLimits } from "./lib/limits";
import { getsScriptedAnswers } from "./lib/scripted";

/** The writer gives up after four minutes, twice over, so by then something broke. */
const STUCK_AFTER = 10 * MINUTE;

/** Every letter costs money. */
const limiter = new RateLimiter(components.rateLimiter, {
  letterPerUser: { kind: "fixed window", rate: 20, period: DAY },
  letterOverall: { kind: "fixed window", rate: 300, period: DAY },
});

const result = v.union(
  v.object({ kind: v.literal("failed"), code: v.string() }),
  v.object({ kind: v.literal("ready"), letter: zodToConvex(CoverLetter) }),
);
type UserCtx = Pick<MutationCtx, "db"> & { userId: Id<"users"> };

/** The letter for a CV. Null when none was asked for, or the CV isn't the caller's. */
export const get = userQuery({
  args: { cvId: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      state: v.union(v.object({ kind: v.literal("working") }), result),
      /** Who signs it, for the name of the file. */
      name: v.string(),
      job: v.string(),
      language: zodToConvex(CvLanguage),
    }),
  ),
  handler: async (ctx, args) => {
    const id = ctx.db.normalizeId("tailoredCvs", args.cvId);
    const row = id && (await ctx.db.get("tailoredCvs", id));
    if (row?.ownerId !== ctx.userId || row.letter === undefined) return null;
    return {
      state: row.letter.state,
      name: row.snapshot.contact?.fullName ?? "",
      job: row.brief.title,
      language: row.cvLanguage,
    };
  },
});

/** Has the letter written, or written again from the CV as it is now. */
export const write = userMutation({
  args: { cvId: v.id("tailoredCvs") },
  returns: v.null(),
  handler: async (ctx, { cvId }) => {
    const row = await ownReadyCv(ctx, cvId);
    if (row.letter?.state.kind === "working") return null;
    if (!(await hasNoLimits(ctx, ctx.userId))) {
      await checkBudget(ctx);
      const perUser = await limiter.limit(ctx, "letterPerUser", { key: ctx.userId });
      if (!perUser.ok) throw backendError("LETTER_LIMIT");
      const overall = await limiter.limit(ctx, "letterOverall");
      if (!overall.ok) throw backendError("AI_NOT_AVAILABLE");
    }
    const attempt = (row.letter?.attempt ?? 0) + 1;
    await ctx.db.patch("tailoredCvs", cvId, { letter: { attempt, state: { kind: "working" } } });
    await ctx.scheduler.runAfter(0, internal.writeLetter.run, { id: cvId, attempt });
    const code: CvErrorCode = "LETTER_FAILED";
    const stuck = { id: cvId, attempt, result: { kind: "failed" as const, code } };
    await ctx.scheduler.runAfter(STUCK_AFTER, internal.letters.finish, stuck);
    return null;
  },
});

/** Saves the user's own version. What they wrote is theirs and is not checked again. */
export const save = userMutation({
  args: { cvId: v.id("tailoredCvs"), text: v.string() },
  returns: v.null(),
  handler: async (ctx, { cvId, text }) => {
    const { row, letter } = await ownLetter(ctx, cvId);
    const parsed = LetterText.safeParse(text);
    if (!parsed.success) throw backendError("LETTER_INVALID");
    await put(ctx, row, editLetter(letter, parsed.data));
    return null;
  },
});

/** The user says that what was doubted is true. */
export const confirm = userMutation({
  args: { cvId: v.id("tailoredCvs") },
  returns: v.null(),
  handler: async (ctx, { cvId }) => {
    const { row, letter } = await ownLetter(ctx, cvId);
    await put(ctx, row, { ...letter, doubts: [] });
    return null;
  },
});

/** What the writer needs to know. Null once this attempt no longer matters. */
export const toWrite = internalQuery({
  args: { id: v.id("tailoredCvs"), attempt: v.number() },
  handler: async (ctx, { id, attempt }) => {
    const row = await ctx.db.get("tailoredCvs", id);
    if (row?.letter?.state.kind !== "working" || row.letter.attempt !== attempt) return null;
    const owner = await ctx.db.get("users", row.ownerId);
    return { row, scripted: getsScriptedAnswers(owner?.email) };
  },
});

export const finish = internalMutation({
  args: { id: v.id("tailoredCvs"), attempt: v.number(), result },
  returns: v.null(),
  handler: async (ctx, { id, attempt, result: state }) => {
    const row = await ctx.db.get("tailoredCvs", id);
    // Deleted, or being written again, in the meantime.
    if (row?.letter?.state.kind !== "working" || row.letter.attempt !== attempt) return null;
    await ctx.db.patch("tailoredCvs", id, { letter: { attempt, state } });
    return null;
  },
});

async function put(ctx: UserCtx, row: Doc<"tailoredCvs">, letter: CoverLetter): Promise<void> {
  const attempt = row.letter?.attempt ?? 1;
  await ctx.db.patch("tailoredCvs", row._id, {
    letter: { attempt, state: { kind: "ready", letter } },
  });
}

/** Someone else's CV looks exactly like a missing one. */
async function ownReadyCv(ctx: UserCtx, id: Id<"tailoredCvs">): Promise<Doc<"tailoredCvs">> {
  const row = await ctx.db.get("tailoredCvs", id);
  if (row?.ownerId !== ctx.userId || row.state.kind !== "ready") {
    throw backendError("TAILORED_NOT_FOUND");
  }
  return row;
}

async function ownLetter(ctx: UserCtx, id: Id<"tailoredCvs">) {
  const row = await ownReadyCv(ctx, id);
  if (row.letter?.state.kind !== "ready") throw backendError("TAILORED_NOT_FOUND");
  return { row, letter: row.letter.state.letter };
}
