import Anthropic from "@anthropic-ai/sdk";
import { Claude } from "./ask.ts";

type Sent = { model: string; output_config: { format: { schema: unknown } } };

/** Claude with a prepared answer and no network, for the tests of the readers. */
export function stubClaude(answer: { text?: string; stop?: string; status?: number }) {
  const sent: Sent[] = [];
  const events = [
    {
      type: "message_start",
      message: {
        id: "msg_1",
        type: "message",
        role: "assistant",
        model: "claude-opus-5-6",
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: 1, output_tokens: 1 },
      },
    },
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    {
      type: "content_block_delta",
      index: 0,
      delta: { type: "text_delta", text: answer.text ?? "" },
    },
    { type: "content_block_stop", index: 0 },
    {
      type: "message_delta",
      delta: { stop_reason: answer.stop ?? "end_turn", stop_sequence: null },
      usage: { output_tokens: 1 },
    },
    { type: "message_stop" },
  ];
  const client = new Anthropic({
    apiKey: "test",
    maxRetries: 0,
    fetch: (_url, init) => {
      sent.push(JSON.parse(init?.body as string) as Sent);
      if (answer.status !== undefined) {
        return Promise.resolve(Response.json({ type: "error" }, { status: answer.status }));
      }
      const body = events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join("");
      return Promise.resolve(
        new Response(body, { headers: { "content-type": "text/event-stream" } }),
      );
    },
  });
  return { claude: new Claude(client), sent };
}
