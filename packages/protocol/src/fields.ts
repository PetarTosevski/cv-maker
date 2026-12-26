/** The kinds of value the profile is made of. Their messages are `FieldProblem` codes. */
import { z } from "zod";
import type { FieldProblem } from "./problems.ts";

const problem = (code: FieldProblem) => code;

/** A required line of text. */
export const line = (max: number) =>
  z
    .string({ error: problem("REQUIRED") })
    .trim()
    .min(1, problem("REQUIRED"))
    .max(max, problem("TOO_LONG"));

/** `2021` or `2021-03`: people often remember only the year. */
export const PartialDate = z
  .string()
  .regex(/^(19|20)\d{2}(-(0[1-9]|1[0-2]))?$/, problem("DATE_INVALID"));

/** A whole day, `1990-03-12`, that really exists. */
export const FullDate = z
  .string()
  .regex(/^(19|20)\d{2}-\d{2}-\d{2}$/, problem("DAY_INVALID"))
  .refine((day) => {
    const date = new Date(`${day}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day);
  }, problem("DAY_INVALID"));

export const Link = z
  .string()
  .max(500, problem("TOO_LONG"))
  .regex(/^https?:\/\/[^\s/]+\.[^\s]+$/i, problem("LINK_INVALID"));

/** Whether `end` is certainly before `start`, comparing only what both of them say. */
export function endsBeforeStart(start: string | undefined, end: string | undefined): boolean {
  if (start === undefined || end === undefined) return false;
  const known = Math.min(start.length, end.length);
  return end.slice(0, known) < start.slice(0, known);
}
