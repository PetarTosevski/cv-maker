import { expect, it } from "vitest";
import { costOf } from "./ai-cost.ts";

it("estimates what a call cost from its tokens", () => {
  // A real tailored CV: 12,849 tokens in and 4,630 out.
  expect(costOf({ model: "claude-opus-5-6", input: 12_849, output: 4_630 })).toBeCloseTo(0.144, 3);
  expect(costOf({ model: "claude-haiku-5-5", input: 1_000_000, output: 0 })).toBe(0.1);
});

it("guesses no price for a model it doesn't know", () => {
  expect(costOf({ model: "claude-next", input: 10, output: 10 })).toBeNull();
});
