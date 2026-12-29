/**
 * A cover letter says nothing the profile doesn't, like the CV it goes with.
 * It is written from the experience chosen for that CV. Whatever may say more
 * is not removed, because a letter with a hole reads badly: it is named, and
 * the user changes it or says it is true before the letter can be used.
 */
import type { CoverLetter, CvLanguage, CvPlan, ProfileSnapshot, TargetBrief } from "@cv/protocol";
import { newNumbers } from "./numbers.ts";
import { plain } from "./plain-text.ts";
import { factsOf } from "./statement-facts.ts";
import type { Claim, ProfileEntries } from "./wording-ports.ts";

export interface LetterTask {
  language: CvLanguage;
  brief: TargetBrief;
  /** The experience shown in the CV, in the user's own words. */
  entries: ProfileEntries;
  /** Who signs it, if the profile says. */
  name: string | null;
}

/** The paragraphs the AI wrote, greeting and closing included, before anything is checked. */
export interface LetterDraft {
  paragraphs: string[];
}

/** Writes the letter for one job, in the language of the CV. */
export interface LetterWriter {
  write(task: LetterTask): Promise<LetterDraft>;
}

/** What a letter for this CV is written from: what the CV shows, and nothing it leaves out. */
export function letterTask(parts: {
  plan: CvPlan;
  snapshot: ProfileSnapshot;
  brief: TargetBrief;
  language: CvLanguage;
}): LetterTask {
  const { plan, snapshot, brief, language } = parts;
  const shown = new Map(
    plan.items
      .filter(({ decision }) => decision !== "drop")
      .map(({ entryId, statementIds }) => [entryId, new Set(statementIds)]),
  );
  const entries = snapshot.entries.flatMap(({ id, entry }) => {
    const wanted = shown.get(id);
    if (wanted === undefined) return [];
    const statements = entry.statements.filter((statement) => wanted.has(statement.id));
    return [{ id, entry: { ...entry, statements } }];
  });
  return { language, brief, entries, name: snapshot.contact?.fullName ?? null };
}

/** Everything the letter may say about the person. */
export function personFacts({ entries, name }: LetterTask): string {
  const lines = entries.map(({ entry }) => {
    const { kind, ...details } = entry.details;
    // All of it, also what a CV doesn't print: the employer's story, the tools.
    const facts = Object.entries(details)
      .filter(([, value]) => value !== undefined)
      .map(([field, value]) => `${field}: ${String(value)}`)
      .join("; ");
    const said = entry.statements.map((statement) => `- ${factsOf(statement)}`);
    return [`(${kind}) ${facts}`, ...said].join("\n");
  });
  return [name ?? "", ...lines].filter(Boolean).join("\n");
}

/** Everything the letter may say about the job. None of it is about the person. */
export function jobFacts({ brief }: LetterTask): string {
  const asks = brief.requirements.map(({ text }) => `- ${text}`);
  return [[brief.title, brief.employer].filter(Boolean).join(", "), ...asks].join("\n");
}

const paragraphsOf = (draft: LetterDraft) =>
  draft.paragraphs.map((paragraph) => paragraph.trim()).filter((paragraph) => paragraph !== "");

/** One claim per paragraph, for the reviewer to compare with what is known. */
export function letterClaims(draft: LetterDraft, task: LetterTask): Claim[] {
  const source = `ABOUT THE PERSON\n${personFacts(task)}\n\nABOUT THE JOB\n${jobFacts(task)}`;
  return paragraphsOf(draft).map((text, index) => ({ id: String(index), source, text }));
}

/** The letter, with what the reviewer found and every number that comes from nowhere. */
export function checkLetter(
  draft: LetterDraft,
  task: LetterTask,
  findings: { id: string; added: string }[],
): CoverLetter | null {
  const text = paragraphsOf(draft).join("\n\n");
  if (text === "") return null;
  const numbers = newNumbers(text, [personFacts(task), jobFacts(task)]);
  const doubts = [...findings.map(({ added }) => added.trim()), ...numbers];
  return { text, doubts: stillIn(text, doubts) };
}

/** The letter after the user changed it: a doubt about words that are gone is gone too. */
export function editLetter(letter: CoverLetter, text: string): CoverLetter {
  return { text, doubts: stillIn(text, letter.doubts) };
}

function stillIn(text: string, doubts: string[]): string[] {
  const kept = doubts.filter((doubt) => doubt !== "" && plain(text).includes(plain(doubt)));
  return [...new Set(kept)];
}
