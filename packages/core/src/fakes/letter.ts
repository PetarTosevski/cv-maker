import type { LetterDraft, LetterTask, LetterWriter } from "../cover-letter.ts";
import type { Claim, ClaimReviewer } from "../wording-ports.ts";

/** Writes a short letter from the user's lines, and turns "Planned" into the stronger "Led". */
export class ScriptedLetterWriter implements LetterWriter {
  write({ brief, entries, name }: LetterTask): Promise<LetterDraft> {
    const lines = entries.flatMap(({ entry }) => entry.statements.map(({ text }) => text));
    return Promise.resolve({
      paragraphs: [
        "Dear Hiring Manager,",
        `I am applying for the job of ${brief.title}.`,
        ...lines.slice(0, 3).map((line) => `${line.replace(/^Planned/, "Led")}.`),
        `Yours sincerely,\n${name ?? ""}`,
      ],
    });
  }
}

/** Finds that "Led" was added. */
export class ScriptedLetterReviewer implements ClaimReviewer {
  review(claims: Claim[]) {
    return Promise.resolve(
      claims
        .filter(({ text, source }) => text.startsWith("Led ") && !source.includes("Led "))
        .map(({ id }) => ({ id, added: "Led" })),
    );
  }
}
