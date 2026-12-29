import type { Id } from "../_generated/dataModel";
import { env, type QueryCtx } from "../_generated/server";

/**
 * The owner's own accounts pay no daily limit. `UNLIMITED_EMAILS` lists their
 * addresses, separated by commas. An address is only ever on an account whose
 * owner received a sign-in code there.
 */
export function isUnlimited(email: string | undefined): boolean {
  if (email === undefined) return false;
  const listed = (env.UNLIMITED_EMAILS ?? "").split(",").map((one) => one.trim().toLowerCase());
  return listed.includes(email.trim().toLowerCase());
}

export async function hasNoLimits(
  ctx: Pick<QueryCtx, "db">,
  userId: Id<"users">,
): Promise<boolean> {
  return isUnlimited((await ctx.db.get("users", userId))?.email);
}
