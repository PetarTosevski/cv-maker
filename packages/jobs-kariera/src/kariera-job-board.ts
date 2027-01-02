/**
 * Finds jobs in Macedonia with the public search page of kariera.mk. Its
 * robots.txt allows programs to read it and to use what is public for
 * searching. Every job leads to its ad there.
 *
 * The site lists jobs with the words in their title, open ones and then ended
 * ones, and after them jobs that only mention the words, in the same order. So
 * open jobs can follow ended ones, and the pages are read on until there are
 * enough.
 */
import { CvError, type JobBoard } from "@cv/core";
import type { FoundJob, FoundJobs, JobSearch } from "@cv/protocol";
import { parse, type HTMLElement } from "node-html-parser";
import { cityNumber } from "./cities.ts";

const SITE = "https://kariera.mk";
const PER_PAGE = 10;
/** Of 50 jobs each, so one is enough for most searches. */
const MAX_THEIR_PAGES = 4;
const MAX_WORDS = 50;
const TEN_SECONDS = 10_000;
const NOTHING: FoundJobs = { total: 0, more: false, jobs: [] };

export class KarieraJobBoard implements JobBoard {
  private readonly fetch: typeof fetch;

  constructor(send: typeof fetch = (...args) => fetch(...args)) {
    this.fetch = send;
  }

  async search({ what, place, page }: JobSearch): Promise<FoundJobs> {
    const city = place.where === undefined ? undefined : cityNumber(place.where);
    // Jobs from the whole country under the name of a town would be wrong.
    if (place.where !== undefined && city === undefined) return NOTHING;
    const query = new URLSearchParams({
      s: what.slice(0, MAX_WORDS),
      ...(city !== undefined && { city: String(city) }),
    });
    const from = (page - 1) * PER_PAGE;
    const open = new Map<string, FoundJob>();
    let last = false;
    for (
      let theirs = 1;
      theirs <= MAX_THEIR_PAGES && !last && open.size <= from + PER_PAGE;
      theirs++
    ) {
      if (theirs > 1) query.set("page", String(theirs));
      const found = readPage(await this.#page(`${SITE}/search?${query}`));
      for (const job of found.jobs) open.set(job.id, job);
      last = found.last;
    }
    return {
      total: last ? open.size : null,
      more: open.size > from + PER_PAGE,
      jobs: [...open.values()].slice(from, from + PER_PAGE),
    };
  }

  async #page(address: string): Promise<string> {
    const response = await this.fetch(address, { signal: AbortSignal.timeout(TEN_SECONDS) }).catch(
      () => {
        throw new CvError("JOB_SEARCH_FAILED");
      },
    );
    if (response.status === 429) throw new CvError("JOB_SEARCH_BUSY");
    if (!response.ok) {
      throw new CvError("JOB_SEARCH_FAILED", { cause: `status ${response.status}` });
    }
    return await response.text();
  }
}

function readPage(html: string): { jobs: FoundJob[]; last: boolean } {
  const root = parse(html);
  if (root.querySelector("#v2SearchText") === null) {
    throw new CvError("JOB_SEARCH_FAILED", { cause: "unexpected page" });
  }
  const open = root.querySelectorAll(".v2-search-result").filter((card) => !hasEnded(card));
  const jobs = open.flatMap((card) => toJob(card) ?? []);
  if (open.length > 0 && jobs.length === 0) {
    throw new CvError("JOB_SEARCH_FAILED", { cause: "unexpected results" });
  }
  return { jobs, last: root.querySelector("#v2SearchLoadMore") === null };
}

/** The site keeps listing a job for six months after it closes. */
const hasEnded = (card: HTMLElement) => card.querySelector(".v2-search-ended") !== null;

/** Null without a title or a link to the ad. */
function toJob(card: HTMLElement): FoundJob | null {
  const text = (selector: string) => card.querySelector(selector)?.text.trim() ?? "";
  const path = card.querySelector(".v2-search-job-link")?.getAttribute("href") ?? "";
  const title = text(".v2-search-job-link");
  if (!/^\/job\/[\w-]+\/[\w-]*$/.test(path) || title === "") return null;
  const [day, month, year] =
    /(\d{2})\.(\d{2})\.(\d{4})/.exec(text(".v2-search-meta"))?.slice(1) ?? [];
  return {
    id: `kariera:${path.split("/")[2]}`,
    source: "kariera",
    title,
    employer: text(".v2-search-company") || null,
    place: text(".v2-search-meta span"),
    extract: "",
    link: SITE + path,
    postedOn: null,
    closesOn: year === undefined ? null : `${year}-${month}-${day}`,
    salary: null,
  };
}
