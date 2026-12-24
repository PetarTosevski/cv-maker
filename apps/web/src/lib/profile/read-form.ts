/** Turns a submitted form into something to save, or says what is wrong with each field. */
import {
  ContactDraft,
  EntryDraft,
  isFieldProblem,
  type EntryKind,
  type FieldProblem,
} from "@cv/protocol";
import type { z } from "zod";
import { readDate } from "./date-text";
import { ENTRY_FORMS } from "./entry-fields";

export type Problems = Partial<Record<string, FieldProblem>>;
export type FormResult<T> = { ok: true; value: T } | { ok: false; problems: Problems };

/** What was typed, or undefined for a field left empty. */
function typed(form: FormData, name: string): string | undefined {
  const value = form.get(name);
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

export function readEntryForm(kind: EntryKind, form: FormData): FormResult<EntryDraft> {
  const details: Record<string, unknown> = { kind };
  for (const { name, type } of ENTRY_FORMS[kind].fields) {
    const text = typed(form, name);
    if (text === undefined) continue;
    if (type === "current") details[name] = true;
    else details[name] = type === "date" ? readDate(text) : text;
  }
  // Something still going on has no end, whatever is left in that field.
  if (details.current === true) delete details.end;
  const lines = (typed(form, "statements") ?? "").split("\n");
  // People paste lists with their bullets.
  const statements = lines.map((text) => text.replace(/^\s*[•*–-]\s+/, "").trim()).filter(Boolean);
  return check(EntryDraft, { details, statements });
}

export function readContactForm(form: FormData): FormResult<ContactDraft> {
  const names = Object.keys(ContactDraft.shape);
  return check(ContactDraft, Object.fromEntries(names.map((name) => [name, typed(form, name)])));
}

function check<T extends z.ZodType>(schema: T, value: unknown): FormResult<z.infer<T>> {
  const result = schema.safeParse(value);
  if (result.success) return { ok: true, value: result.data };
  const problems: Problems = {};
  for (const { path, message } of result.error.issues) {
    const field = String((path[0] === "details" ? path[1] : path[0]) ?? "");
    problems[field] ??= isFieldProblem(message) ? message : "REQUIRED";
  }
  return { ok: false, problems };
}
