import { z } from "zod";

/**
 * Where a fact came from. Every fact in the profile has at least one, so every
 * statement in a CV can be traced back to something the user provided.
 */
export const Source = z.discriminatedUnion("kind", [
  /** The user typed the fact into their profile. */
  z.object({ kind: z.literal("typed") }),
  /** A passage of a CV the user uploaded, word for word. */
  z.object({ kind: z.literal("cv"), documentId: z.string().min(1), passage: z.string().min(1) }),
  /** What the user answered to a question from the app. */
  z.object({ kind: z.literal("answer"), question: z.string().min(1), answer: z.string().min(1) }),
]);
export type Source = z.infer<typeof Source>;

export const Sources = z.array(Source).min(1);
