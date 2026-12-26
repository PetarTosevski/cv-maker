import type { FoundJobs, JobSearch } from "@cv/protocol";

/** A service that finds jobs. Implementations pass `describeJobBoardContract`. */
export interface JobBoard {
  search(search: JobSearch): Promise<FoundJobs>;
}
