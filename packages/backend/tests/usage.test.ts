import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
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
