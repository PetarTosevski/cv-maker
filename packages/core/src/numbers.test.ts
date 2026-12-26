import { expect, it } from "vitest";
import { newNumbers } from "./numbers.ts";

it("sees the same number however it is written", () => {
  expect(newNumbers("from 2,000 to 9 500 (3.5%)", ["од 2.000 на 9.500, 3,5%"])).toEqual([]);
});

it("finds a changed or invented number", () => {
  expect(newNumbers("grew sales by 40% in 2019", ["grew sales, 2017 - 2019"])).toEqual(["40"]);
  expect(newNumbers("20,000 users", ["2,000 users"])).toEqual(["20000"]);
});
