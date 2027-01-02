/** Finding jobs for the signed-in user. Results are shown and never stored. */
import { isCvError, joinFound, type CvError } from "@cv/core";
import { FoundJobs, JobSearch } from "@cv/protocol";
import { DAY, RateLimiter } from "@convex-dev/rate-limiter";
import { zodToConvex } from "convex-helpers/server/zod4";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import { internalQuery } from "./_generated/server";
import { backendError } from "./lib/errors";
import { admit, scriptedServicesFor, servicesFor } from "./lib/jobBoards";
import { isUnlimited } from "./lib/limits";
import { userAction } from "./lib/functions";
import { getsScriptedAnswers } from "./lib/scripted";

const limiter = new RateLimiter(components.rateLimiter, {
  searchPerUser: { kind: "fixed window", rate: 100, period: DAY },
});

export const run = userAction({
  args: { search: zodToConvex(JobSearch) },
  returns: zodToConvex(FoundJobs),
  handler: async (ctx, args): Promise<FoundJobs> => {
    const searcher = await ctx.runQuery(internal.jobSearch.searcher, { userId: ctx.userId });
    if (searcher === null) throw backendError("NOT_SIGNED_IN");
    const search = JobSearch.safeParse(args.search);
    if (!search.success) throw backendError("JOB_SEARCH_INVALID");
    const { country } = search.data.place;
    const services = (searcher.scripted ? scriptedServicesFor : servicesFor)(country);
    if (services.length === 0) throw backendError("JOB_SEARCH_NOT_COVERED");
    if (!searcher.unlimited) {
      const perUser = await limiter.limit(ctx, "searchPerUser", { key: ctx.userId });
      if (!perUser.ok) throw backendError("JOB_SEARCH_LIMIT");
    }
    const answers = await Promise.allSettled(
      services.map(async ({ source, board }) => {
        // The services' own limits hold for everyone.
        await admit(ctx, source, country);
        return await board.search(search.data);
      }),
    );
    const found: FoundJobs[] = [];
    const failures: CvError[] = [];
    for (const [index, answer] of answers.entries()) {
      if (answer.status === "fulfilled") {
        found.push(answer.value);
        continue;
      }
      const error: unknown = answer.reason;
      if (!isCvError(error)) throw error;
      const why = typeof error.cause === "string" ? error.cause : "no cause";
      console.error(`Job search failed: ${services[index]?.source} ${error.code} (${why})`);
      failures.push(error);
    }
    // One service that fails doesn't hide what the others found.
    const [failure] = failures;
    if (found.length === 0 && failure) throw backendError(failure.code);
    return joinFound(found);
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
