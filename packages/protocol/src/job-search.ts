/** Looking for jobs with a licensed job search service. */
import { z } from "zod";
import { line } from "./fields.ts";
import { TargetCountry } from "./target.ts";

/** Where the service has jobs. Checked against it on 2026-12-26. */
export const SearchCountry = TargetCountry.extract([
  "AT",
  "BE",
  "CH",
  "DE",
  "ES",
  "FR",
  "GB",
  "IT",
  "NL",
  "PL",
]);
export type SearchCountry = z.infer<typeof SearchCountry>;

export const MAX_PLACES = 5;

export const SearchPlace = z.object({
  country: SearchCountry,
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

export const FoundJob = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  employer: z.string().nullable(),
  place: z.string(),
  /** The first lines only: the service doesn't give the whole ad. */
  extract: z.string(),
  /** Leads to the ad. */
  link: z.string().regex(/^https:\/\//),
  postedOn: z.string(),
  /** Per year, and only if the employer states it. */
  salary: z
    .object({ min: z.number(), max: z.number(), currency: z.enum(["GBP", "EUR", "CHF", "PLN"]) })
    .nullable(),
});
export type FoundJob = z.infer<typeof FoundJob>;

export const FoundJobs = z.object({ total: z.number(), jobs: z.array(FoundJob) });
export type FoundJobs = z.infer<typeof FoundJobs>;
