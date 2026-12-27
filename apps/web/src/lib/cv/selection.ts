/** What is open on the CV page. */
export type Tab = "check" | "reasons" | "job" | "settings";

/** A part of the CV the user picked: a row of the reasons, and maybe one text in it. */
export interface Selection {
  /** An entry, "contact" or "summary". */
  row: string;
  /** The key of a worded part, to change it straight away. */
  part: string | null;
}
