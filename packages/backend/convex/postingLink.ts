"use node";

/** Adds a job from a link: opens the page, takes the posting from it, and has it read. */
import { isCvError, postingAddress, postingFromPage } from "@cv/core";
import { ScriptedPostingSource } from "@cv/core/fakes";
import { WebPostingSource } from "@cv/posting-link";
import { Link } from "@cv/protocol";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { reportFailure } from "./lib/ai";
import { backendError } from "./lib/errors";
import { userAction } from "./lib/functions";
import { settings } from "./targets";

const TASK = "Posting link";

export const add = userAction({
  args: { requestId: v.string(), ...settings, link: v.string() },
  returns: v.null(),
  handler: async (ctx, { link, ...rest }) => {
    if (!Link.safeParse(link).success) throw backendError("LINK_INVALID");
    const address = allowed(link);
    const { scripted } = await ctx.runMutation(internal.targets.openLink, { userId: ctx.userId });
    const source = scripted ? new ScriptedPostingSource() : new WebPostingSource();
    let text: string;
    try {
      text = postingFromPage(await source.read(address));
    } catch (error) {
      throw backendError(reportFailure(TASK, error, "LINK_NOT_READABLE"));
    }
    await ctx.runMutation(internal.targets.addFound, { userId: ctx.userId, ...rest, text, link });
    return null;
  },
});

function allowed(link: string): string {
  try {
    return postingAddress(link);
  } catch (error) {
    throw backendError(isCvError(error) ? error.code : "LINK_INVALID");
  }
}
