/**
 * Why a field was refused. The schemas put these codes in their messages, and
 * the app translates them.
 */
export const FIELD_PROBLEMS = [
  "REQUIRED",
  "TOO_LONG",
  "TOO_MANY",
  "DATE_INVALID",
  "DAY_INVALID",
  "END_BEFORE_START",
  "EMAIL_INVALID",
  "LINK_INVALID",
] as const;

export type FieldProblem = (typeof FIELD_PROBLEMS)[number];

export function isFieldProblem(text: string): text is FieldProblem {
  return (FIELD_PROBLEMS as readonly string[]).includes(text);
}
