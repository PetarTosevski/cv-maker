/**
 * Finds jobs with the Jooble API (https://jooble.org/api/about). Every country
 * is a site of its own with a key of its own, good for 100 searches a day.
 */
import { CvError, type JobBoard } from "@cv/core";
import type { FoundJobs, JobSearch, TargetCountry } from "@cv/protocol";
import { z } from "zod";

const PER_PAGE = 10;
const TEN_SECONDS = 10_000;

/** Only what is used. Everything that could be missing may be. */
const Answer = z.object({
  totalCount: z.number(),
  jobs: z.array(
    z.object({
      title: z.string().min(1),
      company: z.string().nullish(),
      location: z.string().nullish(),
      snippet: z.string().nullish(),
      // Shown as a link, so it has to be one of theirs.
      link: z.string().regex(/^https:\/\/([a-z]+\.)?jooble\.org\//),
    }),
  ),
});

export class JoobleJobBoard implements JobBoard {
  private readonly key: string;
  private readonly fetch: typeof fetch;

  /** The key is for the country that is searched. */
  constructor(key: string, send: typeof fetch = (...args) => fetch(...args)) {
    this.key = key;
    this.fetch = send;
  }

  async search({ what, place, page }: JobSearch): Promise<FoundJobs> {
    const address = `https://${siteOf(place.country)}.jooble.org/api/${encodeURIComponent(this.key)}`;
    const response = await this.fetch(address, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        keywords: what,
        location: place.where ?? "",
        page: String(page),
        ResultOnPage: PER_PAGE,
      }),
      signal: AbortSignal.timeout(TEN_SECONDS),
    }).catch(() => {
      // Without the cause: its message can hold the address, and so the key.
      throw new CvError("JOB_SEARCH_FAILED");
    });
    if (response.status === 429) throw new CvError("JOB_SEARCH_USED_UP");
    if (!response.ok) {
      throw new CvError("JOB_SEARCH_FAILED", { cause: `status ${response.status}` });
    }
    const answer = Answer.safeParse(await response.json().catch(() => null));
    if (!answer.success) throw new CvError("JOB_SEARCH_FAILED", { cause: "unexpected answer" });
    const { totalCount, jobs } = answer.data;
    return {
      total: totalCount,
      more: jobs.length > 0 && page * PER_PAGE < totalCount,
      jobs: jobs.slice(0, PER_PAGE).map((ad) => ({
        // Their ids are too long for a number, so the link stands for the ad.
        id: `jooble:${ad.link.split("?")[0]}`,
        source: "jooble",
        title: plainText(ad.title),
        employer: plainText(ad.company ?? "") || null,
        place: plainText(ad.location ?? ""),
        extract: plainText(ad.snippet ?? ""),
        link: ad.link,
        // They say when an ad was last changed, not when it was posted.
        postedOn: null,
        closesOn: null,
        // Free text that doesn't say whether it is for an hour or a year.
        salary: null,
      })),
    };
  }
}

const siteOf = (country: TargetCountry) => (country === "GB" ? "uk" : country.toLowerCase());

/** The search words come back in bold. */
function plainText(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
