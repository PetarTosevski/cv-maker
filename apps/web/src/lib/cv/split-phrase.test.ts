import { expect, it } from "vitest";
import { splitPhrase } from "./split-phrase";

it("finds the words in question whatever their capitals", () => {
  expect(splitPhrase("Led four launches", "led")).toEqual({
    before: "",
    match: "Led",
    after: " four launches",
  });
  expect(splitPhrase("Ги водев тимовите", "ВОДЕВ")?.match).toBe("водев");
});

it("finds nothing when the words aren't there or none are given", () => {
  expect(splitPhrase("Led four launches", "managed")).toBeNull();
  expect(splitPhrase("Led four launches", undefined)).toBeNull();
  expect(splitPhrase("Led four launches", " ")).toBeNull();
});
