import { expect, it } from "vitest";
import { internal } from "../convex/_generated/api";
import { makeTest } from "./setup";

it("runs a backend function", async () => {
  expect(await makeTest().query(internal.health.check, {})).toBe("ok");
});
