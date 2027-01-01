import type {
  ContactDraft,
  CvLanguage,
  Entry,
  Match,
  Requirement,
  TargetBrief,
  WritingStyle,
} from "@cv/protocol";

export type ProfileEntries = { id: string; entry: Entry }[];

/** Says which experience supports which requirement. Passes `describeCvMatcherContract`. */
export interface CvMatcher {
  match(entries: ProfileEntries, requirements: Requirement[]): Promise<Match[]>;
}

export interface WritingTask {
  language: CvLanguage;
  brief: TargetBrief;
  /** What to write, with only the statements that will be shown. */
  entries: ProfileEntries;
  /** The name, title and place at the top, if they still have to be written. */
  contact: ContactDraft | null;
  /** Whether to write the few lines at the top as well. */
  summary: boolean;
  style: WritingStyle;
}

/** What the AI wrote, before anything is checked. */
export interface WritingDraft {
  summary: string;
  /** The contact details have the id `contact`. */
  headings: {
    id: string;
    title: string;
    place: string;
    location: string;
    client?: string;
    context?: string;
  }[];
  statements: { id: string; text: string }[];
}

/** Words the chosen experience for one job, in the language of the CV. */
export interface CvWriter {
  write(task: WritingTask): Promise<WritingDraft>;
}

export interface Claim {
  id: string;
  /** Everything in the profile that may support it. */
  source: string;
  text: string;
}

/** Looks for claims that say more than their source, in any two languages. */
export interface ClaimReviewer {
  /** The unsupported words, for each claim that has any. */
  review(claims: Claim[]): Promise<{ id: string; added: string }[]>;
}
