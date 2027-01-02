import type { FoundJob, FoundJobs, JobSearch } from "@cv/protocol";
import type { JobBoard } from "../job-board.ts";

/** Has the same twelve jobs everywhere, without calling a service. */
export class ScriptedJobBoard implements JobBoard {
  search({ what, place, page }: JobSearch): Promise<FoundJobs> {
    const all = Array.from({ length: 12 }, (_, index): FoundJob => {
      const number = index + 1;
      return {
        id: `${place.country}-${place.where ?? "all"}-${number}`,
        source: place.country === "MK" ? "kariera" : "adzuna",
        title: `${what} ${number}`,
        employer: number % 2 === 0 ? null : "Lipa Tea Company",
        place: place.where ?? place.country,
        extract: `We are looking for a ${what} to join our team…`,
        link:
          place.country === "MK"
            ? `https://kariera.mk/job/${number}/cook`
            : `https://www.adzuna.co.uk/jobs/land/ad/${number}`,
        postedOn: place.country === "MK" ? null : "2026-12-20",
        closesOn: place.country === "MK" ? "2027-01-20" : null,
        salary: number === 1 ? { min: 30_000, max: 35_000, currency: "GBP" } : null,
      };
    });
    const jobs = all.slice((page - 1) * 10, page * 10);
    return Promise.resolve({ total: all.length, more: page * 10 < all.length, jobs });
  }
}
