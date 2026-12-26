import type { FoundJob, FoundJobs, JobSearch } from "@cv/protocol";
import type { JobBoard } from "../job-board.ts";

/** Has the same twelve jobs everywhere, without calling a service. */
export class ScriptedJobBoard implements JobBoard {
  search({ what, place, page }: JobSearch): Promise<FoundJobs> {
    const all = Array.from({ length: 12 }, (_, index): FoundJob => {
      const number = index + 1;
      return {
        id: `${place.country}-${place.where ?? "all"}-${number}`,
        title: `${what} ${number}`,
        employer: number % 2 === 0 ? null : "Lipa Tea Company",
        place: place.where ?? place.country,
        extract: `We are looking for a ${what} to join our team…`,
        link: `https://www.adzuna.co.uk/jobs/land/ad/${number}`,
        postedOn: "2026-12-20",
        salary: number === 1 ? { min: 30_000, max: 35_000, currency: "GBP" } : null,
      };
    });
    return Promise.resolve({ total: all.length, jobs: all.slice((page - 1) * 10, page * 10) });
  }
}
