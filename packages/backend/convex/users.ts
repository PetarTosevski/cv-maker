import { v } from "convex/values";
import { userQuery } from "./lib/functions";
import { isUnlimited } from "./lib/limits";

/** The signed-in account. */
export const me = userQuery({
  args: {},
  returns: v.object({
    email: v.union(v.string(), v.null()),
    /** One of the owner's own accounts, which may see what the app costs. */
    owner: v.boolean(),
  }),
  handler: async (ctx) => {
    const user = await ctx.db.get("users", ctx.userId);
    return { email: user?.email ?? null, owner: isUnlimited(user?.email) };
  },
});
