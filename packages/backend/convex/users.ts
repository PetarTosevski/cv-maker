import { v } from "convex/values";
import { userQuery } from "./lib/functions";

/** The signed-in account. */
export const me = userQuery({
  args: {},
  returns: v.object({ email: v.union(v.string(), v.null()) }),
  handler: async (ctx) => {
    const user = await ctx.db.get("users", ctx.userId);
    return { email: user?.email ?? null };
  },
});
