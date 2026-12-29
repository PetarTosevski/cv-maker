"use node";

/** Works out what one position asks for, and checks the answer against the posting. */
import { ClaudeTargetReader } from "@cv/ai-claude";
import { checkTargetReading } from "@cv/core";
import { ScriptedTargetReader } from "@cv/core/fakes";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";
import { claudeFor, reportFailure } from "./lib/ai";

const TASK = "Position";

export const run = internalAction({
  args: { id: v.id("targets"), attempt: v.number() },
  returns: v.null(),
  handler: async (ctx, { id, attempt }) => {
    const job = await ctx.runQuery(internal.targets.toRead, { id, attempt });
    if (job === null) return null;
    const { input, country, scripted } = job;
    try {
      const reader = scripted
        ? new ScriptedTargetReader()
        : new ClaudeTargetReader(claudeFor(ctx, TASK, "target"));
      const reading =
        input.kind === "posting"
          ? await reader.fromPosting(input.text)
          : await reader.fromTitle(input.title, country);
      const brief = checkTargetReading(reading, input, { next: () => crypto.randomUUID() });
      const result = { kind: "ready" as const, brief };
      await ctx.runMutation(internal.targets.finish, { id, attempt, result });
    } catch (error) {
      const code = reportFailure(TASK, error, "TARGET_FAILED");
      const result = { kind: "failed" as const, code };
      await ctx.runMutation(internal.targets.finish, { id, attempt, result });
    }
    return null;
  },
});
