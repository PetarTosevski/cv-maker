/**
 * Makes one line stronger by asking its owner about it: a few questions, a few
 * more that follow from the answers, then a new line made only of what they said.
 */
import type { CvLanguage, EntryDetails, LineQuestion, Statement, WritingStyle } from "@cv/protocol";
import type { Entry } from "@cv/protocol";
import { newNumbers } from "./numbers.ts";
import { plain } from "./plain-text.ts";
import type { IdGenerator } from "./ports.ts";
import { addAnswer } from "./profile-questions.ts";
import { factsOf } from "./statement-facts.ts";
import type { ClaimReviewer } from "./wording-ports.ts";

const FIRST_QUESTIONS = 4;
const FOLLOW_UPS = 2;

export interface LineTask {
  details: EntryDetails;
  /** The line as its owner wrote it, with everything they said about it before. */
  statement: Statement;
  /** The other lines of the same entry, so nothing is asked that is already known. */
  others: string[];
  style: WritingStyle;
  /** What was asked in this interview so far. */
  asked: LineQuestion[];
}

export interface LineInterviewer {
  /** Questions about the line. With earlier answers, only what follows from them; often nothing. */
  ask(task: LineTask, language: CvLanguage, atMost: number): Promise<string[]>;
}

export interface LineWriter {
  /** The line with the answers worked in; in the language it has now unless another is given. */
  write(task: LineTask, language: CvLanguage | null): Promise<string>;
}

export type InterviewStep =
  | { kind: "asking"; questions: Omit<LineQuestion, "answer">[] }
  /** `added` are words that may claim more than was said. */
  | { kind: "proposal"; text: string; added?: string }
  /** There is nothing useful to ask or to write. */
  | { kind: "nothing" };

/** Takes the interview to where the user has something to do again. */
export async function nextStep(
  ai: { interviewer: LineInterviewer; writer: LineWriter; reviewer: ClaimReviewer },
  task: LineTask,
  /** `rounds`: how many times questions were asked and answered. */
  about: { rounds: number; askIn: CvLanguage; writeIn: CvLanguage | null },
  ids: IdGenerator,
): Promise<InterviewStep> {
  const known = task.asked.some(({ answer }) => answer !== null);
  if (about.rounds > 0 && !known) return { kind: "nothing" };
  if (about.rounds < 2) {
    const atMost = about.rounds === 0 ? FIRST_QUESTIONS : FOLLOW_UPS;
    const asked = await ai.interviewer.ask(task, about.askIn, atMost);
    const questions = usable(asked, task)
      .slice(0, atMost)
      .map((question) => ({ id: ids.next(), question }));
    if (questions.length > 0) return { kind: "asking", questions };
    if (about.rounds === 0) return { kind: "nothing" };
  }
  const { id, text: own } = task.statement;
  const source = factsOf(withAnswers(task));
  const text = (await ai.writer.write(task, about.writeIn)).trim();
  if (text === "" || plain(text) === plain(own) || newNumbers(text, [source]).length > 0) {
    return { kind: "nothing" };
  }
  const [finding] = await ai.reviewer.review([{ id, source, text }]);
  return { kind: "proposal", text, ...(finding && { added: finding.added }) };
}

/** Drops questions that suggest a figure, are too long or were asked before. */
function usable(asked: string[], task: LineTask): string[] {
  const facts = factsOf(withAnswers(task));
  const seen = new Set(task.asked.map(({ question }) => plain(question)));
  return asked
    .map((question) => question.trim())
    .filter((question) => {
      const fits = question !== "" && question.length <= 300 && !seen.has(plain(question));
      seen.add(plain(question));
      return fits && newNumbers(question, [facts]).length === 0;
    });
}

/** The line with the answers of this interview among its sources. */
export function withAnswers({ statement, asked }: Pick<LineTask, "statement" | "asked">) {
  const answers = asked.flatMap(({ question, answer }) =>
    answer === null ? [] : [{ kind: "answer" as const, question, answer }],
  );
  return { ...statement, sources: [...statement.sources, ...answers] };
}

/** The entry with the answers kept beside the line, and the line replaced if there is a new text. */
export function settleLine(
  entry: Entry,
  statementId: string,
  asked: LineQuestion[],
  text: string | null,
): Entry | null {
  let next: Entry | null = entry;
  for (const { question, answer } of asked) {
    if (next && answer !== null) next = addAnswer(next, { statementId, question }, answer);
  }
  if (!next?.statements.some(({ id }) => id === statementId)) return null;
  if (text === null) return next;
  return {
    ...next,
    statements: next.statements.map((item) => (item.id === statementId ? { ...item, text } : item)),
  };
}
