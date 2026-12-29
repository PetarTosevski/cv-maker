/** Finding jobs for the signed-in user. Results are shown and never stored. */
import { CvError, isCvError, type JobBoard } from "@cv/core";
import { ScriptedJobBoard } from "@cv/core/fakes";
import { AdzunaJobBoard } from "@cv/jobs-adzuna";
import { FoundJobs, JobSearch } from "@cv/protocol";
import { DAY, MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { zodToConvex } from "convex-helpers/server/zod4";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import { env, internalQuery } from "./_generated/server";
import { backendError } from "./lib/errors";
import { isUnlimited } from "./lib/limits";
import { userAction } from "./lib/functions";
import { getsScriptedAnswers } from "./lib/scripted";

/** Adzuna doesn't publish its limits, so these are careful. */
const limiter = new RateLimiter(components.rateLimiter, {
  searchPerUser: { kind: "fixed window", rate: 100, period: DAY },
  searchPerMinute: { kind: "fixed window", rate: 20, period: MINUTE },
  searchOverall: { kind: "fixed window", rate: 230, period: DAY },
});

export const run = userAction({
  args: { search: zodToConvex(JobSearch) },
  returns: zodToConvex(FoundJobs),
  handler: async (ctx, args): Promise<FoundJobs> => {
    const searcher = await ctx.runQuery(internal.jobSearch.searcher, { userId: ctx.userId });
    if (searcher === null) throw backendError("NOT_SIGNED_IN");
    const search = JobSearch.safeParse(args.search);
    if (!search.success) throw backendError("JOB_SEARCH_INVALID");
    if (!searcher.unlimited) {
      const perUser = await limiter.limit(ctx, "searchPerUser", { key: ctx.userId });
      if (!perUser.ok) throw backendError("JOB_SEARCH_LIMIT");
    }
    // These two are the job board's own limits, which hold for everyone.
    for (const limit of ["searchPerMinute", "searchOverall"] as const) {
      if (!(await limiter.limit(ctx, limit)).ok) throw backendError("JOB_SEARCH_BUSY");
    }
    try {
      return await boardFor(searcher.scripted).search(search.data);
    } catch (error) {
      if (!isCvError(error)) throw error;
      const why = typeof error.cause === "string" ? error.cause : "no cause";
      console.error(`Job search failed: ${error.code} (${why})`);
      throw backendError(error.code);
    }
  },
});

/** Null when the account no longer exists. */
export const searcher = internalQuery({
  args: { userId: v.id("users") },
  returns: v.union(v.object({ scripted: v.boolean(), unlimited: v.boolean() }), v.null()),
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get("users", userId);
    return (
      user && { scripted: getsScriptedAnswers(user.email), unlimited: isUnlimited(user.email) }
    );
  },
});

function boardFor(scripted: boolean): JobBoard {
  if (scripted) return new ScriptedJobBoard();
  const id = env.ADZUNA_APP_ID?.trim();
  const key = env.ADZUNA_APP_KEY?.trim();
  if (!id || !key) throw new CvError("JOB_SEARCH_FAILED", { cause: "no key is set" });
  return new AdzunaJobBoard({ id, key });
}
