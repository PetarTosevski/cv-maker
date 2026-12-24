/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { expect, it } from "vitest";
import { internal } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");

it("runs a backend function", async () => {
  const t = convexTest({ schema, modules });
  expect(await t.query(internal.health.check, {})).toBe("ok");
});
