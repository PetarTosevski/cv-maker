"use node";

/**
 * Makes one CV: what supports what (AI), what goes in and why (rules), the
 * wording (AI), and two checks of that wording (code, then a separate AI).
 */
import { ClaudeClaimReviewer, ClaudeCvMatcher, ClaudeCvWriter } from "@cv/ai-claude";
import { checkWording, claimsOf, missingWriting, planCv } from "@cv/core";
import { ScriptedClaimReviewer, ScriptedCvMatcher, ScriptedCvWriter } from "@cv/core/fakes";
import type { Wording } from "@cv/protocol";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, type ActionCtx } from "./_generated/server";
import { claudeFor, reportFailure } from "./lib/ai";

const TASK = "Tailored CV";

export const run = internalAction({
  args: { id: v.id("tailoredCvs"), attempt: v.number() },
  returns: v.null(),
  handler: async (ctx, { id, attempt }): Promise<null> => {
    const job = await ctx.runQuery(internal.cvs.toMake, { id, attempt });
    if (job === null) return null;
    const {
      snapshot,
      brief,
      country,
      cvLanguage,
      madeOn,
      overrides,
      wording,
      style = "auto",
      layout = "classic",
    } = job.row;
    try {
      const { matcher, writer, reviewer } = job.scripted ? scripted() : claude(ctx);
      const matches =
        job.row.matches ?? (await matcher.match(snapshot.entries, brief.requirements));
      const plan = planCv({
        entries: snapshot.entries,
        requirements: brief.requirements,
        matches,
        overrides,
        country,
        layout,
        now: madeOn,
      });
      const task = missingWriting({ plan, snapshot, brief, language: cvLanguage, wording, style });
      let added: Wording | null = null;
      if (task !== null) {
        const draft = await writer.write(task);
        added = checkWording(draft, task, await reviewer.review(claimsOf(draft, task)));
      }
      const result = { kind: "ready" as const, matches, added };
      await ctx.runMutation(internal.cvs.finish, { id, attempt, result });
    } catch (error) {
      const code = reportFailure(TASK, error, "TAILOR_FAILED");
      const result = { kind: "failed" as const, code };
      await ctx.runMutation(internal.cvs.finish, { id, attempt, result });
    }
    return null;
  },
});

function claude(ctx: ActionCtx) {
  const ai = claudeFor(ctx, TASK, "cv");
  return {
    matcher: new ClaudeCvMatcher(ai),
    writer: new ClaudeCvWriter(ai),
    reviewer: new ClaudeClaimReviewer(ai),
  };
}

function scripted() {
  return {
    matcher: new ScriptedCvMatcher(),
    writer: new ScriptedCvWriter(),
    reviewer: new ScriptedClaimReviewer(),
  };
}
