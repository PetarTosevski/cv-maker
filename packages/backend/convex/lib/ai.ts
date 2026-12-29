"use node";

/** The AI for a reading, and what is written to the log about it. */
import { Claude } from "@cv/ai-claude";
import { CvError, isCvError, type AiTask, type CvErrorCode } from "@cv/core";
import { internal } from "../_generated/api";
import { env, type ActionCtx } from "../_generated/server";

/** Claude, logging and counting what each call used. The count holds no text and no account. */
export function claudeFor(ctx: Pick<ActionCtx, "runMutation">, task: string, kind: AiTask): Claude {
  const key = env.ANTHROPIC_API_KEY?.trim();
  if (!key) throw new CvError("AI_NOT_AVAILABLE");
  return Claude.withKey(key, async ({ model, input, output }) => {
    console.log(`${task} used ${input} input and ${output} output tokens (${model})`);
    try {
      await ctx.runMutation(internal.usage.record, { task: kind, model, input, output });
    } catch {
      // The answer matters more than the count.
      console.error(`${task}: usage not counted`);
    }
  });
}

/** The code to show the user. Logs only the code and kind of error: messages can repeat the text. */
export function reportFailure(task: string, error: unknown, fallback: CvErrorCode): CvErrorCode {
  const code = isCvError(error) ? error.code : fallback;
  console.error(`${task} failed: ${code} (${causeName(error)})`);
  return code;
}

function causeName(error: unknown): string {
  const cause = isCvError(error) ? error.cause : error;
  if (!(cause instanceof Error)) return typeof cause === "string" ? cause : "no cause";
  const status = "status" in cause ? ` ${String(cause.status)}` : "";
  return `${cause.constructor.name}${status}`;
}
