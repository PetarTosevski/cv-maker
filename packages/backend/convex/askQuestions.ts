"use node";

/** Thinks of questions about the lines of a profile that could say more. */
import { ClaudeQuestionWriter } from "@cv/ai-claude";
import { checkQuestions } from "@cv/core";
import { ScriptedQuestionWriter } from "@cv/core/fakes";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";
import { claudeFor, reportFailure } from "./lib/ai";

const TASK = "Questions";

export const run = internalAction({
  args: { id: v.id("profileQuestions"), attempt: v.number() },
  returns: v.null(),
  handler: async (ctx, { id, attempt }) => {
    const job = await ctx.runQuery(internal.questions.toAsk, { id, attempt });
    if (job === null) return null;
    const { entries, language, scripted } = job;
    try {
      const writer = scripted
        ? new ScriptedQuestionWriter()
        : new ClaudeQuestionWriter(claudeFor(ctx, TASK, "questions"));
      const asked = await writer.ask(entries, language);
      const questions = checkQuestions(asked, entries, { next: () => crypto.randomUUID() });
      const result = { kind: "ready" as const, questions };
      await ctx.runMutation(internal.questions.finish, { id, attempt, result });
    } catch (error) {
      const code = reportFailure(TASK, error, "QUESTIONS_FAILED");
      const result = { kind: "failed" as const, code };
      await ctx.runMutation(internal.questions.finish, { id, attempt, result });
    }
    return null;
  },
});
