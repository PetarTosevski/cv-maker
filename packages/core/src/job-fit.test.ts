import type { Importance, Requirement } from "@cv/protocol";
import { expect, it } from "vitest";
import { jobFit } from "./job-fit.ts";

const ask = (id: string, importance: Importance = "must"): Requirement => ({
  id,
  text: id,
  importance,
  basis: "posting",
});
const fit = (requirements: Requirement[], unmetIds: string[] = [], partlyIds: string[] = []) =>
  jobFit(requirements, { unmetIds, partlyIds });
const musts = ["a", "b", "c", "d", "e"].map((id) => ask(id));

it("counts what is shown, partly shown and asked for, must-haves apart", () => {
  const extras = [ask("x", "nice"), ask("y", "duty"), ask("kind", "trait")];
  expect(fit([...musts, ...extras], ["a", "x"], ["b"])).toMatchObject({
    must: { shown: 3, partly: 1, total: 5 },
    other: { shown: 1, partly: 0, total: 2 },
  });
});

it.each([
  [[], [], "strong"],
  [["a"], [], "good"],
  [["a", "b", "c"], [], "partial"],
  [["a", "b", "c", "d"], [], "weak"],
  [[], ["a", "b", "c", "d", "e"], "partial"],
] as const)("without %j and with only part of %j it is %s", (unmet, partly, level) => {
  expect(fit(musts, [...unmet], [...partly])?.level).toBe(level);
});

it("is never strong without a must-have, however many extras there are", () => {
  const extras = Array.from({ length: 30 }, (_, n) => ask(`x${n}`, "nice"));
  expect(fit([...musts, ...extras], ["a"])?.level).toBe("good");
});

it("says when it rests on what is only assumed", () => {
  expect(fit(musts)?.assumed).toBe(false);
  expect(fit([...musts, { ...ask("z"), basis: "assumed" }])?.assumed).toBe(true);
});

it("gives no estimate when only personal qualities are asked for", () => {
  expect(fit([ask("kind", "trait")])).toBeNull();
});
