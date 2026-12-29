"use node";

/** Thinks of the next questions about a line, or writes it with the answers. */
import { ClaudeClaimReviewer, ClaudeLineInterviewer, ClaudeLineWriter } from "@cv/ai-claude";
import { nextStep } from "@cv/core";
import { ScriptedClaimReviewer, ScriptedLineInterviewer, ScriptedLineWriter } from "@cv/core/fakes";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, type ActionCtx } from "./_generated/server";
import { claudeFor, reportFailure } from "./lib/ai";

const TASK = "Interview";

export const run = internalAction({
  args: { id: v.id("lineInterviews"), attempt: v.number() },
  returns: v.null(),
  handler: async (ctx, { id, attempt }): Promise<null> => {
    const job = await ctx.runQuery(internal.interviews.toRun, { id, attempt });
    if (job === null) return null;
    const { entry, statementId, style, asked, scripted, ...about } = job;
    const statement = entry.statements.find((item) => item.id === statementId);
    if (statement === undefined) return null;
    const others = entry.statements.filter((item) => item !== statement).map(({ text }) => text);
    try {
      const result = await nextStep(
        scripted ? scriptedAi() : claude(ctx),
        { details: entry.details, statement, others, style, asked },
        about,
        { next: () => crypto.randomUUID() },
      );
      await ctx.runMutation(internal.interviews.finish, { id, attempt, result });
    } catch (error) {
      const code = reportFailure(TASK, error, "QUESTIONS_FAILED");
      const result = { kind: "failed" as const, code };
      await ctx.runMutation(internal.interviews.finish, { id, attempt, result });
    }
    return null;
  },
});

function claude(ctx: ActionCtx) {
  const ai = claudeFor(ctx, TASK, "interview");
  return {
    interviewer: new ClaudeLineInterviewer(ai),
    writer: new ClaudeLineWriter(ai),
    reviewer: new ClaudeClaimReviewer(ai),
  };
}

function scriptedAi() {
  return {
    interviewer: new ScriptedLineInterviewer(),
    writer: new ScriptedLineWriter(),
    reviewer: new ScriptedClaimReviewer(),
  };
}
