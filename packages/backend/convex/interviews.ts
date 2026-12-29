/** Making one line of the profile or of a CV stronger by asking about it. */
import { settleLine, type CvErrorCode } from "@cv/core";
import {
  CvLanguage,
  Entry,
  LineQuestion,
  QuestionAnswer,
  WordedText,
  WritingStyle,
} from "@cv/protocol";
import { DAY, MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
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
import { styleOf } from "./lib/cvRow";
import { backendError } from "./lib/errors";
import { checkBudget } from "./lib/budget";
import { hasNoLimits } from "./lib/limits";
import { userMutation, userQuery } from "./lib/functions";
import { interviewState, interviewStep } from "./lib/interviewState";
import { parseProfile } from "./lib/parse";
import { getsScriptedAnswers } from "./lib/scripted";
import { rewordPart } from "./lib/wordingParts";

type UserCtx = MutationCtx & { userId: Id<"users"> };
type Interview = Doc<"lineInterviews">;

/** Three questions to the AI of up to four minutes each; after this something broke. */
const STUCK_AFTER = 13 * MINUTE;

/** Every interview costs money. */
const limiter = new RateLimiter(components.rateLimiter, {
  interviewsPerUser: { kind: "fixed window", rate: 15, period: DAY },
  interviewsOverall: { kind: "fixed window", rate: 300, period: DAY },
});

/** The interview that is open now, if any. */
export const get = userQuery({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      statementId: v.string(),
      cvId: v.union(v.id("tailoredCvs"), v.null()),
      /** How many times the user has answered. */
      rounds: v.number(),
      state: interviewState,
    }),
  ),
  handler: async (ctx) => {
    const row = await rowOf(ctx, ctx.userId);
    if (row === null) return null;
    const { statementId, cvId, rounds, state } = row;
    return { statementId, cvId, rounds, state };
  },
});

/** Starts asking about a line. An interview about another line ends. */
export const start = userMutation({
  args: {
    entryId: v.string(),
    statementId: v.string(),
    cvId: v.union(v.id("tailoredCvs"), v.null()),
    language: zodToConvex(CvLanguage),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const before = await rowOf(ctx, ctx.userId);
    const sameLine = before?.statementId === args.statementId && before.cvId === args.cvId;
    // A double click, or another tab.
    if (sameLine) return null;
    if ((await lineOf(ctx, { ...args, ownerId: ctx.userId })) === null) {
      throw backendError("ENTRY_NOT_FOUND");
    }
    await payFor(ctx);
    const row = {
      ...args,
      ownerId: ctx.userId,
      schemaVersion: 1 as const,
      asked: [],
      rounds: 0,
      attempt: (before?.attempt ?? 0) + 1,
      state: { kind: "working" as const },
    };
    if (before) await ctx.db.replace("lineInterviews", before._id, row);
    const id = before?._id ?? (await ctx.db.insert("lineInterviews", row));
    await startWork(ctx, id, row.attempt);
    return null;
  },
});

/** Takes the answers of one round. A question without one is something the user doesn't know. */
export const answer = userMutation({
  args: { answers: v.array(v.object({ id: v.string(), answer: v.string() })) },
  returns: v.null(),
  handler: async (ctx, { answers }) => {
    const row = await openInterview(ctx);
    const { state } = row;
    if (state.kind !== "asking") throw backendError("QUESTION_NOT_FOUND");
    const given = new Map(answers.map((item) => [item.id, item.answer.trim()]));
    const asked = state.questions.map(({ id, question }): LineQuestion => {
      const text = given.get(id) ?? "";
      return { id, question, answer: text === "" ? null : parseProfile(QuestionAnswer, text) };
    });
    await work(ctx, row, { asked: [...row.asked, ...asked], rounds: row.rounds + 1 });
    return null;
  },
});

/** Tries again after a failure, with the answers given so far. */
export const retry = userMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const row = await openInterview(ctx);
    if (row.state.kind !== "failed") return null;
    await payFor(ctx);
    await work(ctx, row, {});
    return null;
  },
});

/** Ends the interview: with the new line, or with null to keep the old one. The answers stay. */
export const settle = userMutation({
  args: { text: v.union(v.string(), v.null()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const row = await openInterview(ctx);
    if (row.state.kind !== "proposal" && row.state.kind !== "nothing") {
      throw backendError("QUESTION_NOT_FOUND");
    }
    const text = args.text === null ? null : parseProfile(WordedText.shape.text, args.text.trim());
    if (row.cvId === null) {
      if (!(await settleProfile(ctx, row, text))) throw backendError("ENTRY_NOT_FOUND");
    } else {
      await settleCv(ctx, row, row.cvId, text);
    }
    await ctx.db.delete("lineInterviews", row._id);
    return null;
  },
});

/** Ends the interview as if it never happened. */
export const cancel = userMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const row = await rowOf(ctx, ctx.userId);
    if (row) await ctx.db.delete("lineInterviews", row._id);
    return null;
  },
});

/** What the AI needs to know. Null once this attempt no longer matters. */
export const toRun = internalQuery({
  args: { id: v.id("lineInterviews"), attempt: v.number() },
  returns: v.union(
    v.null(),
    v.object({
      entry: zodToConvex(Entry),
      statementId: v.string(),
      style: zodToConvex(WritingStyle),
      asked: v.array(zodToConvex(LineQuestion)),
      rounds: v.number(),
      askIn: zodToConvex(CvLanguage),
      writeIn: v.union(zodToConvex(CvLanguage), v.null()),
      scripted: v.boolean(),
    }),
  ),
  handler: async (ctx, { id, attempt }) => {
    const row = await ctx.db.get("lineInterviews", id);
    if (row?.state.kind !== "working" || row.attempt !== attempt) return null;
    const line = await lineOf(ctx, row);
    if (line === null) return null;
    const owner = await ctx.db.get("users", row.ownerId);
    const { statementId, asked, rounds, language: askIn } = row;
    return {
      ...line,
      statementId,
      asked,
      rounds,
      askIn,
      scripted: getsScriptedAnswers(owner?.email),
    };
  },
});

export const finish = internalMutation({
  args: { id: v.id("lineInterviews"), attempt: v.number(), result: interviewStep },
  returns: v.null(),
  handler: async (ctx, { id, attempt, result }) => {
    const row = await ctx.db.get("lineInterviews", id);
    if (row?.state.kind !== "working" || row.attempt !== attempt) return null;
    await ctx.db.patch("lineInterviews", id, { state: result });
    return null;
  },
});

function rowOf(ctx: Pick<QueryCtx, "db">, ownerId: Id<"users">) {
  return ctx.db
    .query("lineInterviews")
    .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
    .unique();
}

async function openInterview(ctx: UserCtx): Promise<Interview> {
  const row = await rowOf(ctx, ctx.userId);
  if (row === null) throw backendError("QUESTION_NOT_FOUND");
  return row;
}

/** The entry with the line, and how to write it. Null if any of it is gone or someone else's. */
async function lineOf(
  ctx: Pick<QueryCtx, "db">,
  {
    ownerId,
    entryId,
    statementId,
    cvId,
  }: Pick<Interview, "ownerId" | "entryId" | "statementId" | "cvId">,
) {
  const has = (entry: Entry) => entry.statements.some(({ id }) => id === statementId);
  if (cvId === null) {
    const id = ctx.db.normalizeId("profileEntries", entryId);
    const row = id && (await ctx.db.get("profileEntries", id));
    if (row?.ownerId !== ownerId || !has(row.entry)) return null;
    return { entry: row.entry, style: "auto" as const, writeIn: null };
  }
  const cv = await ctx.db.get("tailoredCvs", cvId);
  if (cv?.ownerId !== ownerId) return null;
  const entry = cv.snapshot.entries.find(({ id }) => id === entryId)?.entry;
  if (!entry || !has(entry)) return null;
  return { entry, style: styleOf(cv), writeIn: cv.cvLanguage };
}

/** False if the line is no longer in the profile. */
async function settleProfile(ctx: UserCtx, row: Interview, text: string | null): Promise<boolean> {
  const id = ctx.db.normalizeId("profileEntries", row.entryId);
  const stored = id && (await ctx.db.get("profileEntries", id));
  if (stored?.ownerId !== ctx.userId) return false;
  const entry = settleLine(stored.entry, row.statementId, row.asked, text);
  if (entry === null) return false;
  await ctx.db.patch("profileEntries", stored._id, { entry: Entry.parse(entry) });
  return true;
}

/**
 * The new text is for this CV only. The answers also go into the profile, for
 * other CVs, and into this CV's copy of it, so the CV doesn't count as outdated.
 */
async function settleCv(
  ctx: UserCtx,
  row: Interview,
  cvId: Id<"tailoredCvs">,
  text: string | null,
): Promise<void> {
  const cv = await ctx.db.get("tailoredCvs", cvId);
  if (cv?.ownerId !== ctx.userId || cv.state.kind !== "ready" || cv.wording === null) {
    throw backendError("TAILORED_NOT_FOUND");
  }
  const entries = cv.snapshot.entries.map(({ id, entry }) => ({
    id,
    entry: (id === row.entryId && settleLine(entry, row.statementId, row.asked, null)) || entry,
  }));
  const snapshot = { ...cv.snapshot, entries };
  const part = { kind: "statement" as const, id: row.statementId };
  const wording =
    text === null ? cv.wording : rewordPart(cv.wording, snapshot, part, { kind: "own", text });
  await ctx.db.patch("tailoredCvs", cvId, { snapshot, wording });
  await settleProfile(ctx, row, null);
}

async function work(
  ctx: UserCtx,
  row: Interview,
  changes: Partial<Pick<Interview, "asked" | "rounds">>,
): Promise<void> {
  const attempt = row.attempt + 1;
  const state = { kind: "working" as const };
  await ctx.db.patch("lineInterviews", row._id, { ...changes, attempt, state });
  await startWork(ctx, row._id, attempt);
}

async function startWork(
  ctx: Pick<MutationCtx, "scheduler">,
  id: Id<"lineInterviews">,
  attempt: number,
): Promise<void> {
  await ctx.scheduler.runAfter(0, internal.runInterview.run, { id, attempt });
  const code: CvErrorCode = "QUESTIONS_FAILED";
  const stuck = { id, attempt, result: { kind: "failed" as const, code } };
  await ctx.scheduler.runAfter(STUCK_AFTER, internal.interviews.finish, stuck);
}

async function payFor(ctx: UserCtx): Promise<void> {
  if (await hasNoLimits(ctx, ctx.userId)) return;
  await checkBudget(ctx);
  const perUser = await limiter.limit(ctx, "interviewsPerUser", { key: ctx.userId });
  if (!perUser.ok) throw backendError("QUESTIONS_LIMIT");
  const overall = await limiter.limit(ctx, "interviewsOverall");
  if (!overall.ok) throw backendError("AI_NOT_AVAILABLE");
}
