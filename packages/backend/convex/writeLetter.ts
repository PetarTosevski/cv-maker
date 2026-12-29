"use node";

/** Writes one cover letter (AI) and checks it twice: numbers (code), then claims (a separate AI). */
import { ClaudeLetterReviewer, ClaudeLetterWriter } from "@cv/ai-claude";
import { checkLetter, CvError, letterClaims, letterTask } from "@cv/core";
import { ScriptedLetterReviewer, ScriptedLetterWriter } from "@cv/core/fakes";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, type ActionCtx } from "./_generated/server";
import { claudeFor, reportFailure } from "./lib/ai";
import { planOf } from "./lib/cvRow";

const TASK = "Cover letter";

export const run = internalAction({
  args: { id: v.id("tailoredCvs"), attempt: v.number() },
  returns: v.null(),
  handler: async (ctx, { id, attempt }): Promise<null> => {
    const job = await ctx.runQuery(internal.letters.toWrite, { id, attempt });
    if (job === null) return null;
    const { snapshot, brief, cvLanguage } = job.row;
    try {
      const plan = planOf(job.row);
      if (plan === null) throw new CvError("LETTER_FAILED");
      const { writer, reviewer } = job.scripted ? scripted() : claude(ctx);
      const task = letterTask({ plan, snapshot, brief, language: cvLanguage });
      const draft = await writer.write(task);
      const letter = checkLetter(draft, task, await reviewer.review(letterClaims(draft, task)));
      if (letter === null) throw new CvError("LETTER_FAILED");
      const result = { kind: "ready" as const, letter };
      await ctx.runMutation(internal.letters.finish, { id, attempt, result });
    } catch (error) {
      const code = reportFailure(TASK, error, "LETTER_FAILED");
      const result = { kind: "failed" as const, code };
      await ctx.runMutation(internal.letters.finish, { id, attempt, result });
    }
    return null;
  },
});

function claude(ctx: ActionCtx) {
  const ai = claudeFor(ctx, TASK, "letter");
  return { writer: new ClaudeLetterWriter(ai), reviewer: new ClaudeLetterReviewer(ai) };
}

function scripted() {
  return { writer: new ScriptedLetterWriter(), reviewer: new ScriptedLetterReviewer() };
}
