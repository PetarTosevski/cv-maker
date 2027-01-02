/**
 * Finds jobs with the Adzuna API (https://developer.adzuna.com/docs/search).
 * Its terms ask for a visible, linked "Adzuna" on every ad, and for a licence
 * once listings are shown behind a sign-in to anyone but their finder.
 */
import { CvError, type JobBoard } from "@cv/core";
import type { FoundJob, FoundJobs, JobSearch, TargetCountry } from "@cv/protocol";
import { z } from "zod";

const PER_PAGE = 10;
const TEN_SECONDS = 10_000;

/** Where it has jobs, checked against it on 2026-12-26, and what is paid there. */
const CURRENCY: Partial<Record<TargetCountry, NonNullable<FoundJob["salary"]>["currency"]>> = {
  AT: "EUR",
  BE: "EUR",
  CH: "CHF",
  DE: "EUR",
  ES: "EUR",
  FR: "EUR",
  GB: "GBP",
  IT: "EUR",
  NL: "EUR",
  PL: "PLN",
};

export const coveredByAdzuna = (country: TargetCountry) => country in CURRENCY;

/** Only what is used. Everything that could be missing may be. */
const Answer = z.object({
  count: z.number(),
  results: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      description: z.string().default(""),
      created: z.string(),
      // Shown as a link, so it has to be one of theirs.
      redirect_url: z.string().regex(/^https:\/\/(www\.)?adzuna\.[a-z.]+\//),
      company: z.object({ display_name: z.string().optional() }).optional(),
      location: z.object({ display_name: z.string().optional() }).optional(),
      salary_min: z.number().optional(),
      salary_max: z.number().optional(),
      salary_is_predicted: z.union([z.string(), z.number()]).optional(),
    }),
  ),
});
type Ad = z.infer<typeof Answer>["results"][number];

export class AdzunaJobBoard implements JobBoard {
  private readonly keys: { id: string; key: string };
  private readonly fetch: typeof fetch;

  constructor(keys: { id: string; key: string }, send: typeof fetch = (...args) => fetch(...args)) {
    this.keys = keys;
    this.fetch = send;
  }

  async search({ what, place, page }: JobSearch): Promise<FoundJobs> {
    const query = new URLSearchParams({
      app_id: this.keys.id,
      app_key: this.keys.key,
      results_per_page: String(PER_PAGE),
      what,
      ...(place.where !== undefined && { where: place.where }),
    });
    const country = place.country.toLowerCase();
    const address = `https://api.adzuna.com/v1/api/jobs/${country}/search/${page}?${query}`;
    const response = await this.fetch(address, { signal: AbortSignal.timeout(TEN_SECONDS) }).catch(
      () => {
        // Without the cause: its message can hold the address, and so the key.
        throw new CvError("JOB_SEARCH_FAILED");
      },
    );
    if (response.status === 429) throw new CvError("JOB_SEARCH_BUSY");
    if (!response.ok)
      throw new CvError("JOB_SEARCH_FAILED", { cause: `status ${response.status}` });
    const answer = Answer.safeParse(await response.json().catch(() => null));
    if (!answer.success) throw new CvError("JOB_SEARCH_FAILED", { cause: "unexpected answer" });
    return {
      total: answer.data.count,
      more: answer.data.results.length > 0 && page * PER_PAGE < answer.data.count,
      jobs: answer.data.results.map((ad) => toJob(ad, place.country)),
    };
  }
}

function toJob(ad: Ad, country: TargetCountry): FoundJob {
  return {
    id: `adzuna:${ad.id}`,
    source: "adzuna",
    title: plainText(ad.title),
    employer: ad.company?.display_name ?? null,
    place: ad.location?.display_name ?? "",
    extract: plainText(ad.description),
    link: ad.redirect_url,
    postedOn: ad.created.slice(0, 10),
    closesOn: null,
    salary: statedSalary(ad, country),
  };
}

/** Adzuna guesses a salary when the ad has none. A guess must not look like an offer. */
function statedSalary(ad: Ad, country: TargetCountry): FoundJob["salary"] {
  const { salary_min: min, salary_max: max } = ad;
  const currency = CURRENCY[country];
  if (min === undefined || max === undefined || currency === undefined) return null;
  if (Number(ad.salary_is_predicted) === 1) return null;
  return { min: Math.round(min), max: Math.round(max), currency };
}

/** The search words come back in bold. */
function plainText(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
