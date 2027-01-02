import type { FoundJob, FoundJobs, JobSearch } from "@cv/protocol";

/** A service that finds jobs. Implementations pass `describeJobBoardContract`. */
export interface JobBoard {
  search(search: JobSearch): Promise<FoundJobs>;
}

/** What several services found in one place, as one answer. A job two of them have is shown once. */
export function joinFound(found: FoundJobs[]): FoundJobs {
  const shown = new Map<string, FoundJob>();
  const jobs: FoundJob[] = [];
  for (const job of found.flatMap((one) => one.jobs)) {
    const name = `${job.title}|${job.employer}`.toLowerCase();
    const same = shown.get(name);
    // The same service twice is two openings, perhaps in two towns.
    if (job.employer !== null && same && same.source !== job.source) continue;
    shown.set(name, job);
    jobs.push(job);
  }
  return {
    total: found.reduce<number | null>(
      (sum, { total }) => (sum === null || total === null ? null : sum + total),
      0,
    ),
    more: found.some(({ more }) => more),
    jobs,
  };
}
