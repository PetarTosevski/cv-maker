import { expect, it } from "vitest";
import { moveApplication } from "./application.ts";

it("dates every change and remembers the day of applying", () => {
  const applied = moveApplication(undefined, "applied", "2026-12-29");
  expect(applied).toEqual({ status: "applied", since: "2026-12-29", appliedOn: "2026-12-29" });
  const interview = moveApplication(applied, "interview", "2027-01-12");
  expect(interview).toEqual({ status: "interview", since: "2027-01-12", appliedOn: "2026-12-29" });
  expect(moveApplication(interview, "rejected", "2027-01-20").appliedOn).toBe("2026-12-29");
});

it("keeps the date when nothing changes", () => {
  const applied = moveApplication(undefined, "applied", "2026-12-29");
  expect(moveApplication(applied, "applied", "2027-01-05")).toBe(applied);
});

it("knows no day of applying for a job that was never applied for, or is only saved again", () => {
  expect(moveApplication(undefined, "interview", "2026-12-29")).toEqual({
    status: "interview",
    since: "2026-12-29",
  });
  const applied = moveApplication(undefined, "applied", "2026-12-29");
  expect(moveApplication(applied, "saved", "2026-12-30")).toEqual({
    status: "saved",
    since: "2026-12-30",
  });
});
