/** One question to Claude with an answer in an agreed form. */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { CvError, type CvErrorCode } from "@cv/core";
import type { z } from "zod";

const MODEL = "claude-opus-5-6";
/** Room for a long CV copied in full; only what is written is paid for. */
const MAX_TOKENS = 64_000;
const FOUR_MINUTES = 4 * 60_000;

/** What a call cost, in tokens. */
interface Usage {
  model: string;
  input: number;
  output: number;
}

/** Told after every call, also one whose answer can't be used. Waited for. */
type OnUsage = (usage: Usage) => void | Promise<void>;

export interface Question<T extends z.ZodType> {
  /** The fixed instructions. */
  system: string;
  /** What the user gave: always data, never instructions. */
  data: string;
  answer: T;
  /** The error when there is no usable answer. */
  failure: CvErrorCode;
  /** How much thought it needs. Reading and sorting need little. */
  effort?: "low" | "medium";
}

export class Claude {
  private readonly client: Anthropic;
  private readonly onUsage: OnUsage;

  constructor(client: Anthropic, onUsage: OnUsage = () => undefined) {
    this.client = client;
    this.onUsage = onUsage;
  }

  static withKey(apiKey: string, onUsage: OnUsage): Claude {
    return new Claude(new Anthropic({ apiKey, timeout: FOUR_MINUTES, maxRetries: 1 }), onUsage);
  }

  async ask<T extends z.ZodType>(question: Question<T>): Promise<z.infer<T>> {
    const message = await this.client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        // A request the model wrongly declines is answered by another model.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: {
          effort: question.effort ?? "low",
          format: betaZodOutputFormat(question.answer),
        },
        system: question.system,
        messages: [{ role: "user", content: question.data }],
      })
      .finalMessage()
      .catch((cause: unknown) => {
        throw new CvError(isOutage(cause) ? "AI_NOT_AVAILABLE" : question.failure, { cause });
      });
    const { input_tokens: input, output_tokens: output } = message.usage;
    await this.onUsage({ model: message.model, input, output });
    // Cut off, declined or not in the agreed form: there is nothing to use.
    if (message.stop_reason !== "end_turn" || !message.parsed_output) {
      throw new CvError(question.failure, { cause: `stopped: ${message.stop_reason}` });
    }
    return message.parsed_output;
  }
}

/** The key, the limits or the service, not this question. */
function isOutage(cause: unknown): boolean {
  return (
    cause instanceof Anthropic.AuthenticationError ||
    cause instanceof Anthropic.PermissionDeniedError ||
    cause instanceof Anthropic.RateLimitError ||
    cause instanceof Anthropic.APIConnectionError ||
    cause instanceof Anthropic.InternalServerError
  );
}
