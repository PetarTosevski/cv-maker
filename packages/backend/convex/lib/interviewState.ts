import { v } from "convex/values";

const question = v.object({ id: v.string(), question: v.string() });

/** What an interview can arrive at, as `nextStep` in core returns it. */
export const interviewStep = v.union(
  v.object({ kind: v.literal("asking"), questions: v.array(question) }),
  v.object({ kind: v.literal("proposal"), text: v.string(), added: v.optional(v.string()) }),
  v.object({ kind: v.literal("nothing") }),
  v.object({ kind: v.literal("failed"), code: v.string() }),
);

export const interviewState = v.union(v.object({ kind: v.literal("working") }), interviewStep);
