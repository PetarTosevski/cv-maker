import { TargetBrief } from "@cv/protocol";
import { expect, it } from "vitest";
import {
  samplePosting,
  samplePostingReading,
  ScriptedTargetReader,
  SequentialIds,
} from "./fakes/index.ts";
import { checkTargetReading, editTargetBrief, isCvError } from "./index.ts";
import { describeTargetReaderContract } from "./testing/index.ts";

describeTargetReaderContract("scripted", () => new ScriptedTargetReader());

const posting = { kind: "posting", text: samplePosting } as const;
const brief = () => checkTargetReading(samplePostingReading, posting, new SequentialIds());

it("marks a requirement the posting never states as assumed", () => {
  const invented = { text: "A degree", kind: "must" as const, passage: "A degree is required" };
  const reading = { ...samplePostingReading, requirements: [invented] };
  const { requirements } = checkTargetReading(reading, posting, new SequentialIds());
  expect(requirements).toEqual([
    { id: "id-1", text: "A degree", importance: "must", basis: "assumed" },
  ]);
});

it("everything for a bare job title is an assumption, whatever the AI claims", () => {
  const input = { kind: "title", title: "Shop manager" } as const;
  const result = checkTargetReading(samplePostingReading, input, new SequentialIds());
  expect(TargetBrief.safeParse(result).success).toBe(true);
  expect(result.title).toBe("Shop manager");
  expect(result).not.toHaveProperty("employer");
  expect(new Set(result.requirements.map(({ basis }) => basis))).toEqual(new Set(["assumed"]));
});

it("refuses a text that is not about a job", () => {
  const reading = { title: "", employer: "", requirements: [] };
  expect(() => checkTargetReading(reading, posting, new SequentialIds())).toThrow(
    expect.toSatisfy((e: unknown) => isCvError(e, "NOT_A_JOB")) as Error,
  );
});

it("keeps where untouched lines came from; new ones are the user's", () => {
  const before = brief();
  const edited = editTargetBrief(
    before,
    {
      title: before.title,
      must: ["Google Analytics", "A van"],
      nice: ["Excellent written English"],
      duty: ["Lead the online marketing"],
      trait: [],
    },
    { next: () => "new" },
  );
  expect(edited).not.toHaveProperty("employer");
  expect(
    edited.requirements.map(({ text, importance, basis }) => [text, importance, basis]),
  ).toEqual([
    ["Google Analytics", "must", "posting"],
    ["A van", "must", "user"],
    ["Excellent written English", "nice", "posting"],
    ["Lead the online marketing", "duty", "user"],
  ]);
  expect(edited.requirements[0]?.id).toBe(before.requirements[1]?.id);
});
