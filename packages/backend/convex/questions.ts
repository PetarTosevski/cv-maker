/** Questions that help the signed-in user strengthen their profile. */
import { addAnswer, linesToAsk, type CvErrorCode } from "@cv/core";
import { CvLanguage, Entry, ProfileQuestion, QuestionAnswer } from "@cv/protocol";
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
import { backendError } from "./lib/errors";
import { checkBudget } from "./lib/budget";
import { hasNoLimits } from "./lib/limits";
import { userMutation, userQuery } from "./lib/functions";
import { readProfile } from "./lib/profileRows";
import { getsScriptedAnswers } from "./lib/scripted";

const STUCK_AFTER = 10 * MINUTE;

/** Every round costs money. */
const limiter = new RateLimiter(components.rateLimiter, {
  questionsPerUser: { kind: "fixed window", rate: 15, period: DAY },
  questionsOverall: { kind: "fixed window", rate: 300, period: DAY },
});

const state = v.union(
  v.object({ kind: v.literal("working") }),
  v.object({ kind: v.literal("failed"), code: v.string() }),
  v.object({ kind: v.literal("ready") }),
);

/** The open questions, and whether there are lines left to ask about. */
export const get = userQuery({
  args: {},
  returns: v.object({
    state: v.union(state, v.null()),
    questions: v.array(zodToConvex(ProfileQuestion)),
    canAsk: v.boolean(),
  }),
  handler: async (ctx) => {
    const row = await rowOf(ctx, ctx.userId);
    const { entries } = await readProfile(ctx);
    const lines = new Set(entries.flatMap(({ entry }) => entry.statements.map(({ id }) => id)));
    return {
      state: row?.state ?? null,
      // A line may have been deleted since it was asked about.
      questions: (row?.questions ?? []).filter(({ statementId }) => lines.has(statementId)),
      canAsk: linesToAsk(entries, row?.skipped ?? []).length > 0,
    };
  },
});

/** Has a new round of questions made. */
export const start = userMutation({
  args: { language: zodToConvex(CvLanguage) },
  returns: v.null(),
  handler: async (ctx, { language }) => {
    const row = await rowOf(ctx, ctx.userId);
    if (row?.state.kind === "working") return null;
    const { entries } = await readProfile(ctx);
    const skipped = row?.skipped ?? [];
    if (linesToAsk(entries, skipped).length === 0) throw backendError("NOTHING_TO_ASK");
    if (!(await hasNoLimits(ctx, ctx.userId))) {
      await checkBudget(ctx);
      const perUser = await limiter.limit(ctx, "questionsPerUser", { key: ctx.userId });
      if (!perUser.ok) throw backendError("QUESTIONS_LIMIT");
      const overall = await limiter.limit(ctx, "questionsOverall");
      if (!overall.ok) throw backendError("AI_NOT_AVAILABLE");
    }
    const attempt = (row?.attempt ?? 0) + 1;
    const next = {
      ownerId: ctx.userId,
      schemaVersion: 1 as const,
      language,
      questions: [],
      skipped,
      attempt,
      state: { kind: "working" as const },
    };
    if (row) await ctx.db.replace("profileQuestions", row._id, next);
    const id = row?._id ?? (await ctx.db.insert("profileQuestions", next));
    await ctx.scheduler.runAfter(0, internal.askQuestions.run, { id, attempt });
    const code: CvErrorCode = "QUESTIONS_FAILED";
    const stuck = { id, attempt, result: { kind: "failed" as const, code } };
    await ctx.scheduler.runAfter(STUCK_AFTER, internal.questions.finish, stuck);
    return null;
  },
});

/** Keeps the answer beside the line it is about. */
export const answer = userMutation({
  args: { questionId: v.string(), answer: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { row, question } = await openQuestion(ctx, args.questionId);
    const parsed = QuestionAnswer.safeParse(args.answer);
    if (!parsed.success) throw backendError("PROFILE_INVALID");
    const entryId = ctx.db.normalizeId("profileEntries", question.entryId);
    const stored = entryId && (await ctx.db.get("profileEntries", entryId));
    if (stored?.ownerId !== ctx.userId) throw backendError("ENTRY_NOT_FOUND");
    const entry = addAnswer(stored.entry, question, parsed.data);
    if (entry === null) throw backendError("ENTRY_NOT_FOUND");
    await ctx.db.patch("profileEntries", stored._id, { entry: Entry.parse(entry) });
    await close(ctx, row, question.id);
    return null;
  },
});

/** Drops the question and never asks about that line again. */
export const skip = userMutation({
  args: { questionId: v.string() },
  returns: v.null(),
  handler: async (ctx, { questionId }) => {
    const { row, question } = await openQuestion(ctx, questionId);
    await close(ctx, row, question.id);
    const skipped = [...row.skipped, question.statementId].slice(-1_000);
    await ctx.db.patch("profileQuestions", row._id, { skipped });
    return null;
  },
});

/** What the writer needs to know. Null once this attempt no longer matters. */
export const toAsk = internalQuery({
  args: { id: v.id("profileQuestions"), attempt: v.number() },
  returns: v.union(
    v.null(),
    v.object({
      language: zodToConvex(CvLanguage),
      entries: v.array(v.object({ id: v.string(), entry: zodToConvex(Entry) })),
      scripted: v.boolean(),
    }),
  ),
  handler: async (ctx, { id, attempt }) => {
    const row = await ctx.db.get("profileQuestions", id);
    if (row?.state.kind !== "working" || row.attempt !== attempt) return null;
    const owner = await ctx.db.get("users", row.ownerId);
    const { entries } = await readProfile({ db: ctx.db, userId: row.ownerId });
    return {
      language: row.language,
      entries: linesToAsk(entries, row.skipped),
      scripted: getsScriptedAnswers(owner?.email),
    };
  },
});

export const finish = internalMutation({
  args: {
    id: v.id("profileQuestions"),
    attempt: v.number(),
    result: v.union(
      v.object({ kind: v.literal("failed"), code: v.string() }),
      v.object({ kind: v.literal("ready"), questions: v.array(zodToConvex(ProfileQuestion)) }),
    ),
  },
  returns: v.null(),
  handler: async (ctx, { id, attempt, result }) => {
    const row = await ctx.db.get("profileQuestions", id);
    if (row?.state.kind !== "working" || row.attempt !== attempt) return null;
    const next =
      result.kind === "failed"
        ? { state: result }
        : { state: { kind: "ready" as const }, questions: result.questions };
    await ctx.db.patch("profileQuestions", id, next);
    return null;
  },
});

function rowOf(ctx: Pick<QueryCtx, "db">, ownerId: Id<"users">) {
  return ctx.db
    .query("profileQuestions")
    .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
    .unique();
}

async function openQuestion(ctx: MutationCtx & { userId: Id<"users"> }, questionId: string) {
  const row = await rowOf(ctx, ctx.userId);
  const question = row?.questions.find(({ id }) => id === questionId);
  if (!row || !question) throw backendError("QUESTION_NOT_FOUND");
  return { row, question };
}

async function close(ctx: MutationCtx, row: Doc<"profileQuestions">, id: string): Promise<void> {
  const questions = row.questions.filter((question) => question.id !== id);
  await ctx.db.patch("profileQuestions", row._id, { questions });
}
