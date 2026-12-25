import { isCvError } from "@cv/core";
import { CvReading, TargetReading } from "@cv/protocol";
import { expect, it } from "vitest";
import { z } from "zod";
import { stubClaude } from "./stub-claude.ts";

const question = {
  system: "",
  data: "x",
  answer: z.object({ ok: z.boolean() }),
  failure: "TARGET_FAILED",
} as const;

it.each([
  ["a CV", CvReading],
  ["a position", TargetReading],
])(
  "describes %s in a form the API accepts: every field required, no either-or",
  async (_, answer) => {
    const { claude, sent } = stubClaude({ text: "{}", stop: "refusal" });
    await claude.ask({ ...question, answer }).catch(() => undefined);
    const schema = JSON.stringify(sent[0]?.output_config.format.schema);
    expect(schema).toContain('"required"');
    expect(schema).not.toMatch(/anyOf|oneOf|"null"|nullable/);
  },
);

it.each([
  [{ text: '{"ok":true}', stop: "refusal" }, "TARGET_FAILED"],
  [{ text: '{"ok":', stop: "max_tokens" }, "TARGET_FAILED"],
  [{ text: "", stop: "schema_enforcement_failed" }, "TARGET_FAILED"],
  [{ status: 400 }, "TARGET_FAILED"],
  [{ status: 401 }, "AI_NOT_AVAILABLE"],
  [{ status: 529 }, "AI_NOT_AVAILABLE"],
] as const)("reports %j as %s", async (answer, code) => {
  await expect(stubClaude(answer).claude.ask(question)).rejects.toSatisfy((e) =>
    isCvError(e, code),
  );
});
