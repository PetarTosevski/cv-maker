/** The rules around reading a position. Reading itself is tested in core and ai-claude. */
import { checkTargetReading } from "@cv/core";
import { samplePosting, samplePostingReading, SequentialIds } from "@cv/core/fakes";
import type { TargetInput } from "@cv/protocol";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { errorCode } from "./errors";
import { makeTest, signedInAs, type TestBackend } from "./setup";

// The scheduled reader stays scheduled; each test finishes the reading itself.
beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const refusedWith = (code: string) => (e: unknown) => errorCode(e) === code;
const uk = { country: "GB", cvLanguage: "en" } as const;
const title = (text: string): TargetInput => ({ kind: "title", title: text });
const posting: TargetInput = { kind: "posting", text: samplePosting };

async function ready(t: TestBackend, id: Id<"targets">, attempt = 1) {
  const brief = checkTargetReading(samplePostingReading, posting, new SequentialIds());
  await t.mutation(internal.targets.finish, { id, attempt, result: { kind: "ready", brief } });
}

it("adds several positions at once, and a double click adds them once", async () => {
  const { as } = await signedInAs(makeTest());
  const args = { requestId: "r1", ...uk, inputs: [title("Shop manager"), title("Buyer")] };
  await Promise.all([as.mutation(api.targets.add, args), as.mutation(api.targets.add, args)]);
  const rows = await as.query(api.targets.list, {});
  expect(rows.map(({ label }) => label).sort()).toEqual(["Buyer", "Shop manager"]);
});

it("saves the user's corrections", async () => {
  const t = makeTest();
  const { as } = await signedInAs(t);
  await as.mutation(api.targets.add, { requestId: "r1", ...uk, inputs: [posting] });
  const { id } = (await as.query(api.targets.list, {}))[0]!;
  await ready(t, id);
  await as.mutation(api.targets.edit, {
    id,
    country: "MK",
    cvLanguage: "mk",
    edit: {
      title: "Marketing lead",
      must: ["Google Analytics", "Driving licence"],
      nice: [],
      duty: [],
      trait: [],
    },
  });
  const saved = (await as.query(api.targets.list, {}))[0]!;
  expect(saved).toMatchObject({ country: "MK", cvLanguage: "mk" });
  expect(saved.state).toMatchObject({
    brief: {
      title: "Marketing lead",
      requirements: [
        { text: "Google Analytics", basis: "posting" },
        { text: "Driving licence", basis: "user" },
      ],
    },
  });
});

it("can be tried again, and ignores the late answer of the first try", async () => {
  const t = makeTest();
  const { as } = await signedInAs(t);
  await as.mutation(api.targets.add, { requestId: "r1", ...uk, inputs: [posting] });
  const { id } = (await as.query(api.targets.list, {}))[0]!;
  const failed = { kind: "failed" as const, code: "TARGET_FAILED" };
  await t.mutation(internal.targets.finish, { id, attempt: 1, result: failed });
  await as.mutation(api.targets.retry, { id });
  await t.mutation(internal.targets.finish, { id, attempt: 1, result: failed });
  expect((await as.query(api.targets.list, {}))[0]?.state).toEqual({ kind: "reading" });
  await ready(t, id, 2);
  expect((await as.query(api.targets.list, {}))[0]?.state.kind).toBe("ready");
});

it("limits how many positions are read in a day", async () => {
  const { as } = await signedInAs(makeTest());
  const ten = Array.from({ length: 10 }, (_, n) => title(`Job ${n}`));
  for (let n = 0; n < 4; n++) {
    await as.mutation(api.targets.add, { requestId: `r${n}`, ...uk, inputs: ten });
  }
  await expect(
    as.mutation(api.targets.add, { requestId: "more", ...uk, inputs: [title("One more")] }),
  ).rejects.toSatisfy(refusedWith("TARGET_LIMIT"));
});

it("nobody can see, change or remove another user's position", async () => {
  const t = makeTest();
  const { as: ana } = await signedInAs(t);
  const { as: bo } = await signedInAs(t);
  await ana.mutation(api.targets.add, { requestId: "r1", ...uk, inputs: [posting] });
  const { id } = (await ana.query(api.targets.list, {}))[0]!;
  await ready(t, id);
  expect(await bo.query(api.targets.list, {})).toEqual([]);
  const notFound = refusedWith("TARGET_NOT_FOUND");
  const edit = { title: "Hacked", must: [], nice: [], duty: [], trait: [] };
  await expect(bo.mutation(api.targets.edit, { id, ...uk, edit })).rejects.toSatisfy(notFound);
  await expect(bo.mutation(api.targets.retry, { id })).rejects.toSatisfy(notFound);
  await expect(bo.mutation(api.targets.remove, { id })).rejects.toSatisfy(notFound);
});
