/** Turns the job forms into what the backend expects, or says what is wrong. */
import {
  CvLanguage,
  isFieldProblem,
  Link,
  TargetCountry,
  TargetEdit,
  TargetInput,
  type FieldProblem,
} from "@cv/protocol";
import type { Messages } from "next-intl";
import { readLines } from "../read-lines";

export type JobProblem = Extract<keyof Messages["Problem"], FieldProblem | "TOO_MANY_TITLES">;
export type Result<T> =
  { ok: true; value: T } | { ok: false; problems: Partial<Record<string, JobProblem>> };

/** How the user tells us about a job: its text, where it is, or only what it is called. */
export type JobSource = "posting" | "link" | "title";

const MAX_TITLES = 10;

export function readSettings(form: FormData): { country: TargetCountry; cvLanguage: CvLanguage } {
  return {
    country: TargetCountry.parse(form.get("country")),
    cvLanguage: CvLanguage.parse(form.get("cvLanguage")),
  };
}

export function readNewJobs(
  kind: Exclude<JobSource, "link">,
  form: FormData,
): Result<TargetInput[]> {
  const texts = kind === "title" ? readLines(form, "titles") : [form.get("posting")];
  const field = kind === "title" ? "titles" : "posting";
  if (texts.length === 0) return { ok: false, problems: { [field]: "REQUIRED" } };
  if (texts.length > MAX_TITLES) return { ok: false, problems: { [field]: "TOO_MANY_TITLES" } };
  const inputs: TargetInput[] = [];
  for (const text of texts) {
    const result = TargetInput.safeParse(kind === "title" ? { kind, title: text } : { kind, text });
    if (!result.success) return { ok: false, problems: { [field]: problemOf(result.error) } };
    inputs.push(result.data);
  }
  return { ok: true, value: inputs };
}

export function readJobLink(form: FormData): Result<string> {
  const link = form.get("link");
  if (typeof link !== "string" || link.trim() === "") {
    return { ok: false, problems: { link: "REQUIRED" } };
  }
  const result = Link.safeParse(link.trim());
  if (result.success) return { ok: true, value: result.data };
  return { ok: false, problems: { link: problemOf(result.error) } };
}

export function readJobEdit(form: FormData): Result<TargetEdit> {
  const employer = form.get("employer");
  const result = TargetEdit.safeParse({
    title: form.get("title"),
    employer: typeof employer === "string" && employer.trim() !== "" ? employer : undefined,
    must: readLines(form, "must"),
    nice: readLines(form, "nice"),
    duty: readLines(form, "duty"),
    trait: readLines(form, "trait"),
  });
  if (result.success) return { ok: true, value: result.data };
  const problems: Partial<Record<string, JobProblem>> = {};
  for (const issue of result.error.issues) {
    problems[String(issue.path[0])] ??= isFieldProblem(issue.message) ? issue.message : "REQUIRED";
  }
  return { ok: false, problems };
}

function problemOf(error: { issues: { message: string }[] }): JobProblem {
  const message = error.issues[0]?.message ?? "";
  return isFieldProblem(message) ? message : "REQUIRED";
}
