/**
 * Compares what the AI copied out of a CV with the CV itself. Only what is
 * really in the text goes on, and everything else is listed for the user.
 */
import {
  ContactDraft,
  EntryDetails,
  LanguageLevel,
  type CvReading,
  type Entry,
  type ImportProposal,
  type Source,
  type Statement,
} from "@cv/protocol";
import { plain } from "./plain-text.ts";
import type { IdGenerator } from "./ports.ts";

const NATIVE = ["native", "mothertongue", "мајчин", "матичен"];
const MAX_STATEMENTS = 40;

export function checkReading(
  reading: CvReading,
  text: string,
  /** What a passage of the text is: part of a CV, or part of an answer. */
  sourceOf: (passage: string) => Source,
  ids: IdGenerator,
): ImportProposal {
  const cv = new CvText(text, sourceOf);
  const leftOut: string[] = [];

  /** The value if the CV says it. An empty value was simply not in the CV. */
  const said = (value: string): string | undefined => {
    const trimmed = value.trim();
    if (trimmed === "") return undefined;
    if (cv.says(trimmed)) return trimmed;
    leftOut.push(trimmed);
    return undefined;
  };
  /** Months are written in many ways, so the year is what has to be there. */
  const dated = (value: string): string | undefined => {
    const date = value.trim();
    if (date === "") return undefined;
    if (cv.says(date.slice(0, 4))) return date;
    leftOut.push(date);
    return undefined;
  };
  const period = (item: { start: string; end: string; current: boolean }) => ({
    start: dated(item.start),
    end: item.current ? undefined : dated(item.end),
    current: item.current ? true : undefined,
  });
  const level = (value: string): string | undefined => {
    const wanted = value.trim();
    if (wanted === "") return undefined;
    const known = LanguageLevel.options.find((o) => o.toLowerCase() === wanted.toLowerCase());
    if (known === "native" ? NATIVE.some((word) => cv.says(word)) : known && cv.says(known)) {
      return known;
    }
    leftOut.push(wanted);
    return undefined;
  };

  /** Descriptions of the employer, client or project, and the tools used there. */
  const setting = (item: { context: string[]; tools: string }) => ({
    context:
      item.context
        .flatMap((text) => said(text) ?? [])
        .join("\n")
        .slice(0, 1_500) || undefined,
    tools: said(item.tools)?.slice(0, 500),
  });

  const entries: Entry[] = [];
  const add = (details: Record<string, unknown>, names: string[], lines: string[] = []) => {
    const parsed = EntryDetails.safeParse(withoutEmpty(details));
    // An employer may be missing, but an invented one makes the whole entry doubtful.
    const isNamed = names.every((name) => name.trim() === "" || cv.says(name.trim()));
    if (!parsed.success || !isNamed) {
      // Something it needs is missing or makes no sense, so none of it can be used.
      leftOut.push(names.filter((name) => name.trim() !== "").join(", "), ...lines);
      return;
    }
    const statements: Statement[] = [];
    for (const line of new Set(lines)) {
      const sentence = said(line);
      if (sentence === undefined) continue;
      if (statements.length === MAX_STATEMENTS || sentence.length > 1_000) leftOut.push(sentence);
      else statements.push({ id: ids.next(), text: sentence, sources: [cv.source(sentence)] });
    }
    entries.push({ details: parsed.data, sources: [cv.source(...names)], statements });
  };

  const about: Statement[] = [];
  for (const sentence of new Set(reading.about.flatMap((text) => said(text) ?? []))) {
    if (about.length === MAX_STATEMENTS || sentence.length > 1_000) leftOut.push(sentence);
    else about.push({ id: ids.next(), text: sentence, sources: [cv.source(sentence)] });
  }
  const [first] = about;
  if (first)
    entries.push({ details: { kind: "about" }, sources: first.sources, statements: about });

  for (const job of reading.jobs) {
    const { title, employer, client, location, statements } = job;
    add(
      {
        kind: "job",
        title: said(title),
        employer: said(employer),
        client: said(client),
        location: said(location),
        ...period(job),
        ...setting(job),
      },
      [title, employer, client],
      statements,
    );
  }
  for (const item of reading.education) {
    const { qualification, institution, location, statements } = item;
    add(
      {
        kind: "education",
        // "Finished catering school" names no degree, so the school stands for it.
        ...(qualification.trim() === ""
          ? { qualification: said(institution) }
          : { qualification: said(qualification), institution: said(institution) }),
        location: said(location),
        ...period(item),
      },
      [qualification, institution],
      statements,
    );
  }
  for (const item of reading.projects) {
    add(
      {
        kind: "project",
        name: said(item.name),
        link: webAddress(said(item.link)),
        ...period(item),
        ...setting(item),
      },
      [item.name],
      item.statements,
    );
  }
  for (const name of new Set(reading.skills)) add({ kind: "skill", name: said(name) }, [name]);
  const levelWords: { index: number; words: string }[] = [];
  for (const { name, level: spoken, levelWords: words } of reading.languages) {
    const known = level(spoken);
    const before = entries.length;
    add({ kind: "language", name: said(name), level: known }, [name]);
    const described = known === undefined && entries.length > before ? said(words) : undefined;
    if (described !== undefined) levelWords.push({ index: before, words: described });
  }
  for (const { name, issuer, date } of reading.certifications) {
    add({ kind: "certification", name: said(name), issuer: said(issuer), date: dated(date) }, [
      name,
    ]);
  }

  for (const { name, venue, date, link } of reading.publications) {
    const details = { name: said(name), venue: said(venue), date: dated(date) };
    add({ kind: "publication", ...details, link: webAddress(said(link)) }, [name]);
  }

  const { fullName, headline, email, phone, location, link, link2 } = reading.contact;
  const contact = ContactDraft.safeParse(
    withoutEmpty({
      fullName: said(fullName),
      headline: said(headline),
      email: said(email),
      phone: said(phone),
      location: said(location),
      link: webAddress(said(link)),
      link2: webAddress(said(link2)),
    }),
  );
  return {
    contact: contact.success ? { details: contact.data, sources: [cv.source(fullName)] } : null,
    entries,
    ...(levelWords.length > 0 && { levelWords }),
    leftOut: [...new Set(leftOut.filter((item) => item !== ""))],
  };
}

/** Marks a passage as coming from an uploaded CV. */
export const fromCv =
  (documentId: string) =>
  (passage: string): Source => ({ kind: "cv", documentId, passage });

/** The text of the uploaded CV, and what it says. */
class CvText {
  private readonly all: string;
  private readonly lines: string[];
  private readonly sourceOf: (passage: string) => Source;

  constructor(text: string, sourceOf: (passage: string) => Source) {
    this.all = plain(text);
    this.lines = text.split("\n").map((line) => line.trim());
    this.sourceOf = sourceOf;
  }

  says(value: string): boolean {
    const wanted = plain(value);
    // "Go" is not in the CV just because "Google" is, nor "C" because of "C++".
    if (wanted.length <= 4) return this.hasWord(value);
    return this.all.includes(wanted);
  }

  private hasWord(value: string): boolean {
    const literal = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const word = new RegExp(`(?<![\\p{L}\\p{N}])${literal}(?![\\p{L}\\p{N}+#])`, "iu");
    return this.lines.some((line) => word.test(line));
  }

  /** The lines of the CV these values come from. A value broken across lines is its own passage. */
  source(...values: string[]): Source {
    const passages = values
      .filter((value) => value.trim() !== "")
      .map((value) => this.lines.find((line) => plain(line).includes(plain(value))) ?? value);
    return this.sourceOf([...new Set(passages)].join("\n"));
  }
}

/** CVs often leave out the `https://`. */
function webAddress(link: string | undefined): string | undefined {
  return link === undefined || /^https?:\/\//i.test(link) ? link : `https://${link}`;
}

function withoutEmpty(values: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));
}
