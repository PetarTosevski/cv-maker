/** Questions that turn a plain line into a stronger one, without putting words in the user's mouth. */
import type { CvLanguage, Entry, ProfileQuestion } from "@cv/protocol";
import { newNumbers } from "./numbers.ts";
import type { IdGenerator } from "./ports.ts";
import { answersOf, factsOf, hasNumber } from "./statement-facts.ts";
import type { ProfileEntries } from "./wording-ports.ts";

/** Thinks of one good question for lines that lack a number or a result. */
export interface QuestionWriter {
  ask(
    entries: ProfileEntries,
    language: CvLanguage,
  ): Promise<{ statementId: string; question: string }[]>;
}

const MAX_QUESTIONS = 10;

/** The lines worth asking about: no number yet, not asked before and not skipped. */
export function linesToAsk(entries: ProfileEntries, skipped: readonly string[]): ProfileEntries {
  return entries.flatMap(({ id, entry }) => {
    // What people say about themselves in general has no number to ask for.
    if (entry.details.kind === "about") return [];
    const statements = entry.statements.filter(
      (statement) =>
        !hasNumber(statement) &&
        answersOf(statement).length === 0 &&
        !skipped.includes(statement.id),
    );
    return statements.length === 0 ? [] : [{ id, entry: { ...entry, statements } }];
  });
}

/** Keeps one question per line, and none that suggests a figure of its own. */
export function checkQuestions(
  asked: { statementId: string; question: string }[],
  entries: ProfileEntries,
  ids: IdGenerator,
): ProfileQuestion[] {
  const lines = new Map(
    entries.flatMap(({ id, entry }) =>
      entry.statements.map((statement) => [statement.id, { entryId: id, statement }] as const),
    ),
  );
  const questions: ProfileQuestion[] = [];
  for (const { statementId, question } of asked) {
    const line = lines.get(statementId);
    const text = question.trim().slice(0, 300);
    if (line === undefined || text === "" || questions.length === MAX_QUESTIONS) continue;
    if (newNumbers(text, [factsOf(line.statement)]).length > 0) continue;
    lines.delete(statementId);
    questions.push({ id: ids.next(), entryId: line.entryId, statementId, question: text });
  }
  return questions;
}

/** The entry with the user's answer kept beside the line it is about. Null if the line is gone. */
export function addAnswer(
  entry: Entry,
  { statementId, question }: Pick<ProfileQuestion, "statementId" | "question">,
  answer: string,
): Entry | null {
  if (!entry.statements.some(({ id }) => id === statementId)) return null;
  return {
    ...entry,
    statements: entry.statements.map((statement) =>
      statement.id === statementId
        ? { ...statement, sources: [...statement.sources, { kind: "answer", question, answer }] }
        : statement,
    ),
  };
}
