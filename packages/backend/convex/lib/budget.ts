/** The most the AI calls of one day may cost. Protects the owner from a bill nobody planned. */
import { costOf } from "@cv/core";
import { env, type QueryCtx } from "../_generated/server";
import { backendError } from "./errors";

/** Days are counted in UTC, like the counts they are compared with. */
export const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10);

/**
 * `AI_DAILY_BUDGET_USD`, in US dollars. Null when it isn't set or isn't a
 * number: then there is no cap, only the limits on how often each thing is done.
 */
export function dailyBudget(): number | null {
  const set = env.AI_DAILY_BUDGET_USD?.trim() ?? "";
  const amount = Number(set);
  return set !== "" && Number.isFinite(amount) && amount >= 0 ? amount : null;
}

/** An estimate from list prices. A model whose price isn't known counts as nothing. */
export async function spentToday(ctx: Pick<QueryCtx, "db">): Promise<number> {
  const day = dayOf(Date.now());
  const rows = await ctx.db
    .query("aiUsage")
    .withIndex("by_day", (q) => q.eq("day", day))
    .take(200);
  return rows.reduce((sum, row) => sum + (costOf(row) ?? 0), 0);
}

/**
 * Refuses new AI work once today's calls have cost the budget. Work already
 * started finishes, so a day can end a little above it.
 */
export async function checkBudget(ctx: Pick<QueryCtx, "db">): Promise<void> {
  const budget = dailyBudget();
  if (budget !== null && (await spentToday(ctx)) >= budget) throw backendError("AI_NOT_AVAILABLE");
}
