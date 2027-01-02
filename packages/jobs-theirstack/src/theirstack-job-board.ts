/**
 * Finds jobs with the TheirStack API (https://theirstack.com/en/docs). Every job
 * it returns costs one credit, and a free account has about 350 a month.
 */
import { CvError, type JobBoard } from "@cv/core";
import type { FoundJob, FoundJobs, JobSearch } from "@cv/protocol";
import { z } from "zod";

const ADDRESS = "https://api.theirstack.com/v1/jobs/search";
const PER_PAGE = 10;
/** A free account can't look further. */
const MAX_PAGE = 5;
const MAX_AGE_DAYS = 45;
const MAX_EXTRACT = 300;
const TWENTY_SECONDS = 20_000;

/** Only what is used. Everything that could be missing may be. */
const Answer = z.object({
  metadata: z.object({ total_results: z.number().nullish() }),
  data: z.array(
    z.object({
      id: z.number(),
      job_title: z.string().min(1),
      url: z.string(),
      final_url: z.string().nullish(),
      date_posted: z.string(),
      description: z.string().nullish(),
      short_location: z.string().nullish(),
      company_object: z.object({ name: z.string().nullish() }).nullish(),
    }),
  ),
});
type Ad = z.infer<typeof Answer>["data"][number];

export class TheirStackJobBoard implements JobBoard {
  private readonly key: string;
  private readonly fetch: typeof fetch;

  constructor(key: string, send: typeof fetch = (...args) => fetch(...args)) {
    this.key = key;
    this.fetch = send;
  }

  async search({ what, place, page }: JobSearch): Promise<FoundJobs> {
    if (page > MAX_PAGE) return { total: null, more: false, jobs: [] };
    const response = await this.fetch(ADDRESS, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.key}` },
      body: JSON.stringify({
        job_title_or: [what],
        job_country_code_or: [place.country],
        ...(place.where !== undefined && { job_location_pattern_or: [literal(place.where)] }),
        posted_at_max_age_days: MAX_AGE_DAYS,
        include_total_results: true,
        limit: PER_PAGE,
        page: page - 1,
      }),
      signal: AbortSignal.timeout(TWENTY_SECONDS),
    }).catch(() => {
      throw new CvError("JOB_SEARCH_FAILED");
    });
    if (response.status === 402) throw new CvError("JOB_SEARCH_USED_UP");
    if (response.status === 429) throw new CvError("JOB_SEARCH_BUSY");
    if (!response.ok) {
      throw new CvError("JOB_SEARCH_FAILED", { cause: `status ${response.status}` });
    }
    const answer = Answer.safeParse(await response.json().catch(() => null));
    if (!answer.success) throw new CvError("JOB_SEARCH_FAILED", { cause: "unexpected answer" });
    const { data, metadata } = answer.data;
    const total = metadata.total_results ?? null;
    return {
      total,
      more: data.length === PER_PAGE && page < MAX_PAGE && (total ?? Infinity) > page * PER_PAGE,
      jobs: data.flatMap((ad) => toJob(ad) ?? []),
    };
  }
}

/** Null when nothing safe to open leads to the ad. */
function toJob(ad: Ad): FoundJob | null {
  const link = [ad.final_url, ad.url].find((one) => one?.startsWith("https://"));
  if (!link) return null;
  return {
    id: `theirstack:${ad.id}`,
    source: "theirstack",
    title: ad.job_title,
    employer: ad.company_object?.name ?? null,
    place: ad.short_location ?? "",
    extract: startOf(ad.description ?? ""),
    link,
    postedOn: ad.date_posted.slice(0, 10),
    closesOn: null,
    salary: null,
  };
}

/** The first lines without the marks of its formatting. */
function startOf(description: string): string {
  const text = description
    .replace(/<[^>]*>/g, " ")
    .replace(/[#*_`\\]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length <= MAX_EXTRACT ? text : `${text.slice(0, MAX_EXTRACT).trimEnd()}…`;
}

/** The place is matched as a pattern, so what was typed must not act as one. */
const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
