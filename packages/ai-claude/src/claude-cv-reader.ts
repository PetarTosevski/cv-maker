import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { CvError, type CvReader } from "@cv/core";
import { CvReading } from "@cv/protocol";
import { READ_CV } from "./prompt.ts";

const MODEL = "claude-opus-5-6";
/** Room for a long CV copied in full; only what is written is paid for. */
const MAX_TOKENS = 64_000;
const FOUR_MINUTES = 4 * 60_000;

/** What a call cost, in tokens. */
export interface Usage {
  model: string;
  input: number;
  output: number;
}

/** Reads a CV with the Claude API. */
export class ClaudeCvReader implements CvReader {
  private readonly client: Anthropic;
  private readonly onUsage: (usage: Usage) => void;

  constructor(client: Anthropic, onUsage: (usage: Usage) => void = () => undefined) {
    this.client = client;
    this.onUsage = onUsage;
  }

  async read(text: string): Promise<CvReading> {
    const message = await this.client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        // A request the model wrongly declines is answered by another model.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        // Copying needs little thought.
        output_config: { effort: "low", format: betaZodOutputFormat(CvReading) },
        system: READ_CV,
        messages: [{ role: "user", content: `<cv>\n${text}\n</cv>` }],
      })
      .finalMessage()
      .catch((cause: unknown) => {
        throw expected(cause);
      });
    const { input_tokens: input, output_tokens: output } = message.usage;
    this.onUsage({ model: message.model, input, output });
    // Cut off, declined or not in the agreed form: there is nothing to use.
    if (message.stop_reason !== "end_turn" || !message.parsed_output) {
      throw new CvError("IMPORT_FAILED", { cause: `stopped: ${message.stop_reason}` });
    }
    return message.parsed_output;
  }
}

function expected(cause: unknown): unknown {
  if (
    cause instanceof Anthropic.AuthenticationError ||
    cause instanceof Anthropic.PermissionDeniedError ||
    cause instanceof Anthropic.RateLimitError ||
    cause instanceof Anthropic.APIConnectionError ||
    cause instanceof Anthropic.InternalServerError
  ) {
    return new CvError("AI_NOT_AVAILABLE", { cause });
  }
  return new CvError("IMPORT_FAILED", { cause });
}

export function createClaudeCvReader(apiKey: string, onUsage: (usage: Usage) => void): CvReader {
  const client = new Anthropic({ apiKey, timeout: FOUR_MINUTES, maxRetries: 1 });
  return new ClaudeCvReader(client, onUsage);
}
