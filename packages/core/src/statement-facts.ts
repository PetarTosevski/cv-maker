/** What the user has said about one statement: the line itself and their answers about it. */
import type { Source, Statement } from "@cv/protocol";
import { numbersIn } from "./numbers.ts";
import { plain } from "./plain-text.ts";

type Answer = Extract<Source, { kind: "answer" }>;

/** The answers that add something. A line taken from the user's own story is its own answer. */
export function answersOf({ text, sources }: Pick<Statement, "text" | "sources">): Answer[] {
  return sources.filter(
    (source) => source.kind === "answer" && !plain(source.answer).includes(plain(text)),
  ) as Answer[];
}

/** Everything a CV may say about it. */
export function factsOf(statement: Statement): string {
  const answers = answersOf(statement).map(
    ({ question, answer }) => `[asked: ${question} answered: ${answer}]`,
  );
  return [statement.text, ...answers].join(" ");
}

/** Whether it has a number, which the XYZ style needs. */
export function hasNumber(statement: Statement): boolean {
  return numbersIn(factsOf(statement)).length > 0;
}
