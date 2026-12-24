import { expect, it } from "vitest";
import { ManualClock, SequentialIds } from "./index.ts";

it("ManualClock moves only when advanced", () => {
  const clock = new ManualClock("2026-01-01T00:00:00.000Z");
  expect(clock.now()).toBe("2026-01-01T00:00:00.000Z");
  clock.advance(1_000);
  expect(clock.now()).toBe("2026-01-01T00:00:01.000Z");
});

it("SequentialIds never repeats an id", () => {
  const ids = new SequentialIds();
  expect([ids.next(), ids.next()]).toEqual(["id-1", "id-2"]);
});
