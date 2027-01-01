/**
 * Makes sure the CV says nothing the profile doesn't. A number that isn't in
 * the source is refused outright and the user's own words are used instead.
 * Anything else that may add something is marked for the user to decide.
 */
import type { CvLanguage, WordedHeading, WordedText, Wording } from "@cv/protocol";
import { newNumbers } from "./numbers.ts";
import { heading, headingOf, type Heading } from "./heading.ts";
import { plain } from "./plain-text.ts";
import { isSameName } from "./same-name.ts";
import { factsOf } from "./statement-facts.ts";
import type { Claim, WritingDraft, WritingTask } from "./wording-ports.ts";

const SUMMARY = "summary";
export const CONTACT = "contact";

/** The claims a reviewer has to look at: everything that isn't the profile's own words. */
export function claimsOf(draft: WritingDraft, task: WritingTask): Claim[] {
  const claims: Claim[] = [];
  const add = (id: string, source: string, text: string) => {
    const isNew = plain(text) !== "" && plain(text) !== plain(source);
    if (isNew && newNumbers(text, [source]).length === 0) claims.push({ id, source, text });
  };
  if (task.summary) add(SUMMARY, allFacts(task), draft.summary);
  for (const { id, heading, fixed, ownNames } of headingsIn(task)) {
    const worded = draft.headings.find((item) => item.id === id);
    if (worded && !fixed && needsTranslation(heading, task.language)) {
      const names = ({ title, place, location, client }: Partial<Heading>) =>
        [title, ...(ownNames ? [] : [place]), location, ...(ownNames ? [] : [client])]
          .filter(Boolean)
          .join(" | ");
      add(id, names(heading), names(worded));
    }
  }
  for (const { id, context, written } of contextsIn(draft, task)) {
    add(contextId(id), context, written);
  }
  for (const { entry } of task.entries) {
    for (const statement of entry.statements) {
      const text = draft.statements.find((item) => item.id === statement.id)?.text ?? "";
      if (plain(text) !== plain(statement.text)) add(statement.id, factsOf(statement), text);
    }
  }
  return claims;
}

export function checkWording(
  draft: WritingDraft,
  task: WritingTask,
  findings: { id: string; added: string }[],
): Wording {
  const added = new Map(findings.map((finding) => [finding.id, finding.added]));
  /** `own` is what the user wrote; `source` is everything they have said about it. */
  const worded = (id: string, own: string, text: string, source = own): WordedText => {
    const written = text.trim();
    const refused = written === "" || newNumbers(written, [source]).length > 0;
    if (refused || plain(written) === plain(own)) return { text: own, status: "original" };
    const extra = added.get(id);
    return extra === undefined
      ? { text: written, status: "reworded" }
      : { text: written, status: "check", added: extra };
  };

  // The profile's own description is too long to print, so there are no words
  // of the user's to fall back on: a line with a number of its own is left out.
  // One that may say more is for the user to decide, like any other line.
  const contexts = new Map<string, { context: WordedText }>();
  for (const { id, context, written } of contextsIn(draft, task)) {
    if (newNumbers(written, [context]).length > 0) continue;
    const extra = added.get(contextId(id));
    const status = plain(written) === plain(context) ? "original" : "reworded";
    contexts.set(id, {
      context:
        extra === undefined
          ? { text: written, status }
          : { text: written, status: "check", added: extra },
    });
  }
  const headings = headingsIn(task).map(({ id, heading, fixed, ownNames }): WordedHeading => {
    const { title, place, location, client } = heading;
    const written =
      !fixed && needsTranslation(heading, task.language)
        ? draft.headings.find((item) => item.id === id)
        : undefined;
    // A person's name may change its alphabet and nothing else. If what came
    // back is not the name, the lines may be mixed up, so none of them is used.
    const translated =
      id === CONTACT && written && !isSameName(title, written.title) ? undefined : written;
    const company = (name: string | undefined) => (ownNames ? "" : (name ?? ""));
    return {
      id,
      title: worded(id, title, translated?.title ?? ""),
      ...(place === undefined ? {} : { place: worded(id, place, company(translated?.place)) }),
      ...(location === undefined
        ? {}
        : { location: worded(id, location, translated?.location ?? "") }),
      // A client is a company too, and the writer is not asked for its name.
      ...(client === undefined ? {} : { client: worded(id, client, "") }),
      ...contexts.get(id),
    };
  });
  const statements = task.entries.flatMap(({ entry }) =>
    entry.statements.map((statement) => {
      const written = draft.statements.find((item) => item.id === statement.id)?.text ?? "";
      const { id, text } = statement;
      return { id, worded: worded(id, text, written, factsOf(statement)) };
    }),
  );
  // The summary has no words of the user's to fall back on, so a bad one is left out.
  const summary = worded(SUMMARY, allFacts(task), draft.summary);
  return {
    summary: task.summary && summary.status !== "original" ? summary : null,
    headings,
    statements,
  };
}

const contextId = (entryId: string) => `${entryId}:context`;

/** The entries that describe their employer, client or project, with the line written for it. */
function contextsIn(draft: WritingDraft, task: WritingTask) {
  return task.entries.flatMap(({ id, entry: { details } }) => {
    const context = "context" in details ? details.context : undefined;
    const written = draft.headings.find((item) => item.id === id)?.context?.trim() ?? "";
    return context === undefined || written === "" ? [] : [{ id, context, written }];
  });
}

interface NamedHeading {
  id: string;
  heading: Heading;
  /** Stays as it is in every language. */
  fixed: boolean;
  /**
   * The employer and the client stay as the profile has them: a company has one
   * name, and a spelling made up for another alphabet is not it.
   */
  ownNames: boolean;
}

function headingsIn(task: WritingTask): NamedHeading[] {
  const entries = task.entries.map(({ id, entry }) => ({
    id,
    heading: headingOf(entry),
    // A publication is found by its title, so that is never translated. What
    // the user says about themselves has no heading of its own to translate.
    fixed: entry.details.kind === "publication" || entry.details.kind === "about",
    ownNames: entry.details.kind === "job",
  }));
  if (task.contact === null) return entries;
  const { fullName, headline, location } = task.contact;
  const contact = {
    id: CONTACT,
    heading: heading(fullName, headline, location),
    fixed: false,
    ownNames: false,
  };
  return [contact, ...entries];
}

/** Names already in the CV's alphabet stay exactly as the user has them. */
function needsTranslation(
  { title, place = "", location = "" }: Heading,
  language: CvLanguage,
): boolean {
  const cyrillic = /\p{Script=Cyrillic}/u.test(title + place + location);
  return language === "mk" ? !cyrillic : cyrillic;
}

/** Everything the summary may draw on. */
function allFacts(task: WritingTask): string {
  // The line under the user's name is their own description of themselves.
  const headline = task.contact?.headline;
  const entries = task.entries
    .map(({ entry }) => {
      const { details, statements } = entry;
      const dates = "start" in details ? [details.start, details.end] : [];
      const { title, place, location, client } = headingOf(entry);
      const facts = [title, place, client, location, ...dates].filter(Boolean).join(", ");
      return [facts, ...statements.map((statement) => `- ${factsOf(statement)}`)].join("\n");
    })
    .join("\n");
  return headline ? `${headline}\n${entries}` : entries;
}
