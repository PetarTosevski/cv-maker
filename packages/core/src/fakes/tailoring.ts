import type { Match, Requirement } from "@cv/protocol";
import type { QuestionWriter } from "../profile-questions.ts";
import type {
  Claim,
  ClaimReviewer,
  CvMatcher,
  CvWriter,
  ProfileEntries,
  WritingDraft,
  WritingTask,
} from "../wording-ports.ts";

const words = (text: string) => new Set(text.toLowerCase().match(/\p{L}{5,}/gu) ?? []);

/** Matches a requirement to every statement or name that shares a longer word with it. */
export class ScriptedCvMatcher implements CvMatcher {
  match(entries: ProfileEntries, requirements: Requirement[]): Promise<Match[]> {
    const matches: Match[] = [];
    for (const { id: requirementId, text } of requirements) {
      const wanted = words(text);
      const shares = (other: string) => [...words(other)].some((word) => wanted.has(word));
      for (const { id: entryId, entry } of entries) {
        if (shares(Object.values(entry.details).join(" "))) {
          matches.push({ requirementId, entryId, strength: "strong" });
        }
        for (const statement of entry.statements) {
          if (!shares(statement.text)) continue;
          matches.push({ requirementId, entryId, statementId: statement.id, strength: "strong" });
        }
      }
    }
    return Promise.resolve(matches);
  }
}

/**
 * Keeps the user's words, except that it turns "Planned" into the stronger
 * "Led". What an entry says about its employer or project becomes its line,
 * where "A small" turns into "A leading".
 */
export class ScriptedCvWriter implements CvWriter {
  write({ entries, brief }: WritingTask): Promise<WritingDraft> {
    return Promise.resolve({
      summary: `Looking for work as ${brief.title}.`,
      headings: entries.flatMap(({ id, entry: { details } }) =>
        "context" in details && details.context !== undefined
          ? [
              {
                id,
                title: "",
                place: "",
                location: "",
                context: details.context.replace(/^A small/, "A leading"),
              },
            ]
          : [],
      ),
      statements: entries.flatMap(({ entry }) =>
        entry.statements.map(({ id, text }) => ({ id, text: text.replace(/^Planned/, "Led") })),
      ),
    });
  }
}

/** Finds that "Led" or "leading" was added. */
export class ScriptedClaimReviewer implements ClaimReviewer {
  review(claims: Claim[]) {
    return Promise.resolve(
      claims.flatMap(({ id, text, source }) => {
        const added = ["Led", "leading"].find(
          (word) => text.startsWith(word === "Led" ? word : `A ${word}`) && !source.includes(word),
        );
        return added === undefined ? [] : [{ id, added }];
      }),
    );
  }
}

/** Asks how many times for every line. */
export class ScriptedQuestionWriter implements QuestionWriter {
  ask(entries: ProfileEntries) {
    return Promise.resolve(
      entries.flatMap(({ entry }) =>
        entry.statements.map(({ id, text }) => ({
          statementId: id,
          question: `How many? (${text})`,
        })),
      ),
    );
  }
}
