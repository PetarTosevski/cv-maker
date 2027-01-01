import type { Entry } from "@cv/protocol";
import { expect, it } from "vitest";
import { employments, spanOf } from "./employments.ts";

const sources = [{ kind: "typed" as const }];
type Job = Extract<Entry["details"], { kind: "job" }>;
const job = (id: string, more: Partial<Job>) => ({
  id,
  entry: {
    details: { kind: "job" as const, title: "Tester", employer: "Acme", ...more },
    sources,
    statements: [],
  },
});
const groups = (...jobs: ReturnType<typeof job>[]) =>
  employments(jobs).map(({ members, forClients }) => [
    members.map(({ id }) => id).join("+"),
    forClients,
  ]);

it("joins jobs for clients of one employer that follow one another", () => {
  const c = job("c", { client: "Shopko", start: "2022-07", current: true });
  const b = job("b", { client: "Nova Bank", start: "2021-02", end: "2022-03" });
  const a = job("a", { start: "2021-02", end: "2021-12" });
  expect(groups(c, b, a)).toEqual([["c+b+a", true]]);
  expect(spanOf([c, b, a])).toEqual({ start: "2021-02", current: true });
  expect(spanOf([b, a])).toEqual({ start: "2021-02", end: "2022-03" });
});

it("leaves jobs alone that name no client, as before", () => {
  const later = job("later", { start: "2021", current: true });
  const earlier = job("earlier", { start: "2019", end: "2020" });
  expect(groups(later, earlier)).toEqual([
    ["later", false],
    ["earlier", false],
  ]);
});

it("keeps apart what a reader must see as apart", () => {
  const now = job("now", { client: "Shopko", start: "2022-07", current: true });
  const sameTime = { client: "Nova Bank", start: "2021-02", end: "2022-06" };
  const apart = (other: ReturnType<typeof job>, ...between: ReturnType<typeof job>[]) =>
    groups(now, ...between, other).length > 1;
  expect(apart(job("x", sameTime))).toBe(false);
  expect(apart(job("x", { ...sameTime, title: "Lead" }))).toBe(true);
  expect(apart(job("x", { ...sameTime, employer: "Other" }))).toBe(true);
  expect(apart(job("x", { ...sameTime, location: "Bitola" }))).toBe(true);
  // Six months or more between them, or dates that are not known.
  expect(apart(job("x", { ...sameTime, end: "2022-01" }))).toBe(false);
  expect(apart(job("x", { ...sameTime, end: "2021-12" }))).toBe(true);
  expect(apart(job("x", { client: "Nova Bank" }))).toBe(true);
  // Another employer in between: the user left and came back.
  const away = job("away", { employer: "Other", start: "2022-05", end: "2022-06" });
  expect(apart(job("x", { ...sameTime, end: "2022-04" }), away)).toBe(true);
  // Without an employer nothing says the clients belong together.
  const free = { employer: undefined };
  expect(
    groups(
      job("f2", { ...free, client: "B", start: "2023", current: true }),
      job("f1", { ...free, ...sameTime }),
    ),
  ).toHaveLength(2);
});

it("takes only one job without a client into an employment", () => {
  const c = job("c", { client: "Shopko", start: "2022", current: true });
  const own = job("own", { start: "2021", current: true });
  const older = job("older", { start: "2020", end: "2021" });
  expect(groups(c, own, older)).toEqual([
    ["c+own", true],
    ["older", false],
  ]);
});
