/** What a position asks for: checked when the AI reads it, kept true when the user edits it. */
import {
  Importance,
  MAX_REQUIREMENTS,
  type Requirement,
  type TargetBrief,
  type TargetEdit,
  type TargetInput,
  type TargetReading,
} from "@cv/protocol";
import { CvError } from "./errors.ts";
import { plain } from "./plain-text.ts";
import type { IdGenerator } from "./ports.ts";

/**
 * Turns a reading into a brief. A requirement counts as the employer's only if
 * the posting really contains its passage; otherwise it is marked as assumed.
 */
export function checkTargetReading(
  reading: TargetReading,
  input: TargetInput,
  ids: IdGenerator,
): TargetBrief {
  const posting = input.kind === "posting" ? plain(input.text) : "";
  const inPosting = (text: string) => plain(text) !== "" && posting.includes(plain(text));

  const seen = new Set<string>();
  const requirements: Requirement[] = [];
  for (const { text, kind, passage } of reading.requirements) {
    const short = text.trim().slice(0, 300);
    if (short === "" || seen.has(plain(short)) || requirements.length === MAX_REQUIREMENTS)
      continue;
    seen.add(plain(short));
    requirements.push({
      id: ids.next(),
      text: short,
      importance: kind,
      basis: inPosting(passage) ? "posting" : "assumed",
    });
  }

  // The user's own title stands. From a posting, one that isn't there is no title.
  const found = reading.title.trim();
  const title = input.kind === "title" ? input.title : inPosting(found) ? found : "";
  if (title === "" || requirements.length === 0) throw new CvError("NOT_A_JOB");
  const employer = reading.employer.trim();
  return {
    title: title.slice(0, 200),
    ...(inPosting(employer) ? { employer: employer.slice(0, 200) } : {}),
    requirements,
  };
}

/** The brief after the user's corrections. Lines they left alone keep where they came from. */
export function editTargetBrief(
  previous: TargetBrief,
  edit: TargetEdit,
  ids: IdGenerator,
): TargetBrief {
  const known = new Map(previous.requirements.map((item) => [item.text, item]));
  const used = new Set<string>();
  const read = (lines: string[], importance: Requirement["importance"]): Requirement[] =>
    lines.flatMap((text) => {
      if (used.has(text)) return [];
      used.add(text);
      const before = known.get(text);
      return [{ id: before?.id ?? ids.next(), text, importance, basis: before?.basis ?? "user" }];
    });
  const requirements = Importance.options.flatMap((importance) =>
    read(edit[importance], importance),
  );
  return {
    title: edit.title,
    ...(edit.employer === undefined ? {} : { employer: edit.employer }),
    requirements: requirements.slice(0, MAX_REQUIREMENTS),
  };
}
