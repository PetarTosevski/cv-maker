import { z } from "zod";
import { FullDate, line, Link } from "./fields.ts";
import type { FieldProblem } from "./problems.ts";

/**
 * The top of a CV. The date of birth is shown only where it is usual and only if
 * the user switches it on for that CV. It is never sent to the AI.
 */
export const ContactDraft = z.object({
  fullName: line(200),
  headline: line(200).optional(),
  email: z.email("EMAIL_INVALID" satisfies FieldProblem).optional(),
  phone: line(50).optional(),
  location: line(200).optional(),
  link: Link.optional(),
  /** A second one: many people have both a profile on a job site and their own work to show. */
  link2: Link.optional(),
  birthDate: FullDate.optional(),
});
export type ContactDraft = z.infer<typeof ContactDraft>;
