import { expect, it } from "vitest";
import { normalizeEmail } from "./index.ts";

it("gives one spelling per address", () => {
  expect(normalizeEmail("  Ana@Example.com ")).toBe("ana@example.com");
});

it("returns null for something that is not an address", () => {
  expect(normalizeEmail("ana at example")).toBeNull();
});
