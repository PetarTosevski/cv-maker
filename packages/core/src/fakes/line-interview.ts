import type { LineInterviewer, LineTask, LineWriter } from "../line-interview.ts";

/** Asks two questions, and one more after an answer. */
export class ScriptedLineInterviewer implements LineInterviewer {
  ask({ asked }: LineTask) {
    return Promise.resolve(
      asked.length === 0 ? ["How many?", "Was that you or someone else?"] : ["How often?"],
    );
  }
}

/** Puts the answers behind the line. */
export class ScriptedLineWriter implements LineWriter {
  write({ statement, asked }: LineTask) {
    const answers = asked.flatMap(({ answer }) => (answer === null ? [] : [answer]));
    return Promise.resolve(`${statement.text}: ${answers.join(", ")}`);
  }
}
