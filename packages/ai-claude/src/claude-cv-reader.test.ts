import Anthropic from "@anthropic-ai/sdk";
import { isCvError } from "@cv/core";
import { sampleCvText, sampleReading } from "@cv/core/fakes";
import { describeCvReaderContract } from "@cv/core/testing";
import { expect, it } from "vitest";
import { ClaudeCvReader } from "./claude-cv-reader.ts";

type Sent = { model: string; output_config: { format: { schema: unknown } } };

/** The API's side of a streamed answer, with no network. */
function stubClient(answer: { text?: string; stop?: string; status?: number }) {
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
  return { client, sent };
}

const good = { text: JSON.stringify(sampleReading) };

describeCvReaderContract("Claude", () => new ClaudeCvReader(stubClient(good).client));

it("sends a schema the API accepts: every field required, no either-or", async () => {
  const { client, sent } = stubClient(good);
  await new ClaudeCvReader(client).read(sampleCvText);
  const schema = JSON.stringify(sent[0]?.output_config.format.schema);
  expect(schema).toContain('"required"');
  expect(schema).not.toMatch(/anyOf|oneOf|"null"|nullable/);
});

it.each([
  [{ ...good, stop: "refusal" }, "IMPORT_FAILED"],
  [{ text: '{"contact":', stop: "max_tokens" }, "IMPORT_FAILED"],
  [{ text: "", stop: "schema_enforcement_failed" }, "IMPORT_FAILED"],
  [{ status: 401 }, "AI_NOT_AVAILABLE"],
  [{ status: 529 }, "AI_NOT_AVAILABLE"],
  [{ status: 400 }, "IMPORT_FAILED"],
] as const)("reports %j as %s", async (answer, code) => {
  const reader = new ClaudeCvReader(stubClient(answer).client);
  await expect(reader.read(sampleCvText)).rejects.toSatisfy((e) => isCvError(e, code));
});
