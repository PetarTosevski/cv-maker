import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { errorCode } from "./errors";
import { makeTest, signedInAs, type TestBackend } from "./setup";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("UNLIMITED_EMAILS", "owner@example.com");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

async function owner(t: TestBackend) {
  const { as, userId } = await signedInAs(t);
  await t.run((ctx) => ctx.db.patch("users", userId, { email: "owner@example.com" }));
  return as;
}
const cv = { task: "cv", model: "claude-opus-5-6" } as const;

it("adds up the calls of a day by kind and model, and estimates their cost", async () => {
  const t = makeTest();
  vi.setSystemTime(new Date("2026-12-28T23:00:00Z"));
  await t.mutation(internal.usage.record, { ...cv, input: 10_000, output: 4_000 });
  vi.setSystemTime(new Date("2026-12-29T09:00:00Z"));
  await t.mutation(internal.usage.record, { ...cv, input: 12_000, output: 5_000 });
  await t.mutation(internal.usage.record, { ...cv, input: 8_000, output: 5_000 });
  const unknown = { task: "import", model: "new-model" } as const;
  await t.mutation(internal.usage.record, { ...unknown, input: 1, output: 2 });

  const as = await owner(t);
  expect(await as.query(api.usage.recent, {})).toEqual([
    { day: "2026-12-29", ...unknown, calls: 1, input: 1, output: 2, cost: null },
    { day: "2026-12-29", ...cv, calls: 2, input: 20_000, output: 10_000, cost: 0.28 },
    { day: "2026-12-28", ...cv, calls: 1, input: 10_000, output: 4_000, cost: 0.12 },
  ]);
  expect((await as.query(api.users.me, {})).owner).toBe(true);
});

it("shows nothing to another account, and nothing older than thirty days", async () => {
  const t = makeTest();
  vi.setSystemTime(new Date("2026-11-29T09:00:00Z"));
  await t.mutation(internal.usage.record, { ...cv, input: 1, output: 1 });
  vi.setSystemTime(new Date("2026-12-29T09:00:00Z"));
  expect(await (await owner(t)).query(api.usage.recent, {})).toEqual([]);
  const { as: stranger } = await signedInAs(t);
  expect(await stranger.query(api.usage.recent, {})).toBeNull();
});

it("refuses new AI work once the day has cost its budget, except for the owner", async () => {
  vi.stubEnv("AI_DAILY_BUDGET_USD", "0.25");
  const t = makeTest();
  vi.setSystemTime(new Date("2026-12-29T09:00:00Z"));
  const { as: stranger } = await signedInAs(t);
  const add = (as: typeof stranger, requestId: string) =>
    as.mutation(api.targets.add, {
      requestId,
      country: "GB",
      cvLanguage: "en",
      inputs: [{ kind: "title", title: "Baker" }],
    });
  await t.mutation(internal.usage.record, { ...cv, input: 10_000, output: 4_000 });
  await add(stranger, "below");

  await t.mutation(internal.usage.record, { ...cv, input: 10_000, output: 5_000 });
  await expect(add(stranger, "above")).rejects.toSatisfy(
    (cause) => errorCode(cause) === "AI_NOT_AVAILABLE",
  );
  const as = await owner(t);
  await add(as, "owner");
  expect(await as.query(api.usage.today, {})).toEqual({ spent: 0.26, budget: 0.25 });
  expect(await stranger.query(api.usage.today, {})).toBeNull();

  // A new day starts from nothing.
  vi.setSystemTime(new Date("2026-12-30T00:00:01Z"));
  await add(stranger, "tomorrow");
});

it("has no cap when none is set, or when what is set is not an amount", async () => {
  const t = makeTest();
  const as = await owner(t);
  await t.mutation(internal.usage.record, { ...cv, input: 9_000_000, output: 9_000_000 });
  expect((await as.query(api.usage.today, {}))?.budget).toBeNull();
  vi.stubEnv("AI_DAILY_BUDGET_USD", "ten");
  expect((await as.query(api.usage.today, {}))?.budget).toBeNull();
  const { as: stranger } = await signedInAs(t);
  await stranger.mutation(api.targets.add, {
    requestId: "r",
    country: "GB",
    cvLanguage: "en",
    inputs: [{ kind: "title", title: "Baker" }],
  });
});
