import { FoundJobs } from "@cv/protocol";
import { describe, expect, it } from "vitest";
import type { JobBoard } from "../index.ts";

/** What every JobBoard must do. Each implementation runs this against itself. */
export function describeJobBoardContract(name: string, make: () => JobBoard): void {
  describe(`JobBoard contract: ${name}`, () => {
    it("finds jobs with a title and a link, at most ten at a time", async () => {
      const place = { country: "GB", where: "Leeds" } as const;
      const found = FoundJobs.parse(await make().search({ what: "cook", place, page: 1 }));
      expect(found.jobs.length).toBeGreaterThan(0);
      expect(found.jobs.length).toBeLessThanOrEqual(10);
      expect(found.total).toBeGreaterThanOrEqual(found.jobs.length);
      expect(new Set(found.jobs.map(({ id }) => id)).size).toBe(found.jobs.length);
    });
  });
}
