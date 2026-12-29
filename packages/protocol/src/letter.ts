import { z } from "zod";
import { line } from "./fields.ts";

/** A full page of text, with room to spare. */
export const MAX_LETTER = 6_000;
export const LetterText = line(MAX_LETTER);

/** A cover letter for one job, as plain text with a blank line between paragraphs. */
export const CoverLetter = z.object({
  text: LetterText,
  /**
   * Words that may say more than the profile does. The user changes them or
   * says they are true; until then the letter can't be downloaded.
   */
  doubts: z.array(z.string()),
});
export type CoverLetter = z.infer<typeof CoverLetter>;
