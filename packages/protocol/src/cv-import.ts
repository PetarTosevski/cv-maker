import { z } from "zod";
import { ContactDraft } from "./contact.ts";
import { Entry } from "./entry.ts";
import { Sources } from "./source.ts";

/** What an uploaded CV would add to the profile, waiting for the user's decision. */
export const ImportProposal = z.object({
  contact: z.object({ details: ContactDraft, sources: Sources }).nullable(),
  entries: z.array(Entry),
  /**
   * Language levels the CV gives in words the app has no name for ("fluent"),
   * by the entry's place in `entries`. The user picks the level; it is never guessed.
   */
  levelWords: z.array(z.object({ index: z.number(), words: z.string() })).optional(),
  /** Texts that were left out because they could not be found in the CV. */
  leftOut: z.array(z.string()),
});
export type ImportProposal = z.infer<typeof ImportProposal>;
