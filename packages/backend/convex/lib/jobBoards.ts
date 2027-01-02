/** Which services look for jobs in a country, and how often each may be asked. */
import { CvError, type CvErrorCode, type JobBoard } from "@cv/core";
import { ScriptedJobBoard } from "@cv/core/fakes";
import { AdzunaJobBoard, coveredByAdzuna } from "@cv/jobs-adzuna";
import { JoobleJobBoard } from "@cv/jobs-jooble";
import { KarieraJobBoard } from "@cv/jobs-kariera";
import { TheirStackJobBoard } from "@cv/jobs-theirstack";
import type { JobSearchSource, TargetCountry } from "@cv/protocol";
import { DAY, MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { components } from "../_generated/api";
import { env, type ActionCtx } from "../_generated/server";

/**
 * The services' own limits, which hold for everyone together. Adzuna and
 * kariera.mk publish none, so theirs are careful. Jooble allows 100 a day for
 * each country. TheirStack counts jobs, ten to a search: 350 a month are free.
 */
const limiter = new RateLimiter(components.rateLimiter, {
  searchPerMinute: { kind: "fixed window", rate: 20, period: MINUTE },
  searchOverall: { kind: "fixed window", rate: 230, period: DAY },
  karieraPerMinute: { kind: "fixed window", rate: 20, period: MINUTE },
  karieraPerDay: { kind: "fixed window", rate: 500, period: DAY },
  jooblePerDay: { kind: "fixed window", rate: 95, period: DAY },
  theirstackPerMonth: { kind: "fixed window", rate: 33, period: 31 * DAY },
});

const LIMITS = {
  adzuna: [
    ["searchPerMinute", "JOB_SEARCH_BUSY"],
    ["searchOverall", "JOB_SEARCH_BUSY"],
  ],
  kariera: [
    ["karieraPerMinute", "JOB_SEARCH_BUSY"],
    ["karieraPerDay", "JOB_SEARCH_USED_UP"],
  ],
  jooble: [["jooblePerDay", "JOB_SEARCH_USED_UP"]],
  theirstack: [["theirstackPerMonth", "JOB_SEARCH_USED_UP"]],
} as const satisfies Record<JobSearchSource, readonly (readonly [string, CvErrorCode])[]>;

/** TheirStack is asked only where little else looks: its free jobs are few. */
const THEIRSTACK: readonly TargetCountry[] = ["MK", "IS"];

export interface Service {
  source: JobSearchSource;
  board: JobBoard;
}

/** The services with a key that cover the country. None may. */
export function servicesFor(country: TargetCountry): Service[] {
  const services: Service[] = [];
  const id = env.ADZUNA_APP_ID?.trim();
  const key = env.ADZUNA_APP_KEY?.trim();
  if (coveredByAdzuna(country) && id && key) {
    services.push({ source: "adzuna", board: new AdzunaJobBoard({ id, key }) });
  }
  if (country === "MK") services.push({ source: "kariera", board: new KarieraJobBoard() });
  const jooble = joobleKey(country);
  if (jooble) services.push({ source: "jooble", board: new JoobleJobBoard(jooble) });
  const theirstack = env.THEIRSTACK_API_KEY?.trim();
  if (THEIRSTACK.includes(country) && theirstack) {
    services.push({ source: "theirstack", board: new TheirStackJobBoard(theirstack) });
  }
  return services;
}

/** The same everywhere but in Iceland, which stands for a country nobody covers. */
export function scriptedServicesFor(country: TargetCountry): Service[] {
  return country === "IS" ? [] : [{ source: "adzuna", board: new ScriptedJobBoard() }];
}

/** Counts a search against the limits of its service, or refuses it. */
export async function admit(
  ctx: ActionCtx,
  source: JobSearchSource,
  country: TargetCountry,
): Promise<void> {
  for (const [name, code] of LIMITS[source]) {
    const asked = source === "jooble" ? { key: country } : {};
    if (!(await limiter.limit(ctx, name, asked)).ok) throw new CvError(code);
  }
}

function joobleKey(country: TargetCountry): string | undefined {
  const keys = (env.JOOBLE_KEYS ?? "").split(",").map((pair) => pair.trim().split(":"));
  return keys.find(([code]) => code?.trim().toUpperCase() === country)?.[1]?.trim();
}
