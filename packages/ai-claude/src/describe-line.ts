import { factsOf, type LineTask } from "@cv/core";

/** One line of a profile as text: where it belongs, what stands beside it and what was asked. */
export function describeLine({ details, statement, others, asked }: LineTask): string {
  const { kind, ...rest } = details;
  const facts = Object.entries(rest)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${name}: ${String(value)}`)
    .join("; ");
  const answers = asked.map(
    ({ question, answer }) => `asked: ${question}\nanswered: ${answer ?? "(doesn't know)"}`,
  );
  return [
    `<entry>(${kind}) ${facts}</entry>`,
    `<other_lines>\n${others.join("\n")}\n</other_lines>`,
    `<line>${factsOf(statement)}</line>`,
    `<interview>\n${answers.join("\n")}\n</interview>`,
  ].join("\n");
}
