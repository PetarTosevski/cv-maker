/** Looking for jobs with job search services. */
import { z } from "zod";
import { line } from "./fields.ts";
import { TargetCountry } from "./target.ts";

export const MAX_PLACES = 5;

export const SearchPlace = z.object({
  country: TargetCountry,
  /** A town or region, or the whole country without it. */
  where: line(100).optional(),
});
export type SearchPlace = z.infer<typeof SearchPlace>;

export const JobSearch = z.object({
  what: line(200),
  place: SearchPlace,
  /** From 1. */
  page: z.number().int().min(1).max(20),
});
export type JobSearch = z.infer<typeof JobSearch>;

/** Who found a job. It decides what has to stand beside it and whether its ad can be read. */
export const JobSearchSource = z.enum(["adzuna", "jooble", "kariera", "theirstack"]);
export type JobSearchSource = z.infer<typeof JobSearchSource>;

export const FoundJob = z.object({
  id: z.string().min(1),
  source: JobSearchSource,
  title: z.string().min(1),
  employer: z.string().nullable(),
  place: z.string(),
  /** The first lines only, or nothing if the service doesn't give them. */
  extract: z.string(),
  /** Leads to the ad. */
  link: z.string().regex(/^https:\/\//),
  /** Days as YYYY-MM-DD, if the service says. */
  postedOn: z.string().nullable(),
  closesOn: z.string().nullable(),
  /** Per year, and only if the employer states it. */
  salary: z
    .object({ min: z.number(), max: z.number(), currency: z.enum(["GBP", "EUR", "CHF", "PLN"]) })
    .nullable(),
});
export type FoundJob = z.infer<typeof FoundJob>;

export const FoundJobs = z.object({
  /** Null when the service doesn't say how many there are. */
  total: z.number().nullable(),
  /** Whether the next page has any. */
  more: z.boolean(),
  jobs: z.array(FoundJob),
});
export type FoundJobs = z.infer<typeof FoundJobs>;
