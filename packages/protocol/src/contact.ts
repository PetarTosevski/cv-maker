import { z } from "zod";
import { line, Link } from "./fields.ts";
import type { FieldProblem } from "./problems.ts";

/**
 * The top of a CV. Photo, date of birth and nationality are left out on
 * purpose: they arrive with the country rules, switched off by default.
 */
export const ContactDraft = z.object({
  fullName: line(200),
  headline: line(200).optional(),
  email: z.email("EMAIL_INVALID" satisfies FieldProblem).optional(),
  phone: line(50).optional(),
  location: line(200).optional(),
  link: Link.optional(),
});
export type ContactDraft = z.infer<typeof ContactDraft>;
