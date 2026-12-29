import { z } from "zod";
import { FullDate, line } from "./fields.ts";
import type { FieldProblem } from "./problems.ts";

/** The language a CV is written in. Independent of the app's own language. */
export const CvLanguage = z.enum(["en", "mk"]);
export type CvLanguage = z.infer<typeof CvLanguage>;

/** Where the user is applying (ISO 3166-1 alpha-2). Sets CV conventions, never the language. */
export const TargetCountry = z.enum([
  "AT",
  "BE",
  "CH",
  "CZ",
  "DE",
  "DK",
  "ES",
  "FI",
  "FR",
  "GB",
  "GR",
  "HR",
  "IE",
  "IS",
  "IT",
  "MK",
  "NL",
  "NO",
  "PL",
  "PT",
  "RS",
  "SE",
]);
export type TargetCountry = z.infer<typeof TargetCountry>;

/** The longest posting accepted: several full pages. */
export const MAX_POSTING = 20_000;
export const MAX_REQUIREMENTS = 40;

/**
 * must: needed to be considered. nice: only an advantage. duty: something the
 * job involves, which experience can show but the posting doesn't demand.
 * trait: a personal quality no CV can prove, so it is listed and never matched.
 */
export const Importance = z.enum(["must", "nice", "duty", "trait"]);
export type Importance = z.infer<typeof Importance>;

/** One thing the employer asks for. */
export const Requirement = z.object({
  id: z.string().min(1),
  text: line(300),
  importance: Importance,
  /**
   * Said by the posting, assumed because it is usual for the job, or written by
   * the user. An assumption is never shown as something the employer said.
   */
  basis: z.enum(["posting", "assumed", "user"]),
});
export type Requirement = z.infer<typeof Requirement>;

/** What a position asks for. A tailored CV is built against this. */
export const TargetBrief = z.object({
  title: line(200),
  employer: line(200).optional(),
  requirements: z.array(Requirement).max(MAX_REQUIREMENTS, "TOO_MANY" satisfies FieldProblem),
});
export type TargetBrief = z.infer<typeof TargetBrief>;

/** The user's corrections: one requirement per line, as they typed them. */
export const TargetEdit = z.object({
  title: line(200),
  employer: line(200).optional(),
  must: z.array(line(300)).max(MAX_REQUIREMENTS, "TOO_MANY" satisfies FieldProblem),
  nice: z.array(line(300)).max(MAX_REQUIREMENTS, "TOO_MANY" satisfies FieldProblem),
  duty: z.array(line(300)).max(MAX_REQUIREMENTS, "TOO_MANY" satisfies FieldProblem),
  trait: z.array(line(300)).max(MAX_REQUIREMENTS, "TOO_MANY" satisfies FieldProblem),
});
export type TargetEdit = z.infer<typeof TargetEdit>;

/** What the user gives for one position: a posting, or only a job title. */
export const TargetInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("posting"), text: line(MAX_POSTING) }),
  z.object({ kind: z.literal("title"), title: line(200) }),
]);
export type TargetInput = z.infer<typeof TargetInput>;

/** What the AI made of a posting or a title, before anything is checked. */
export const TargetReading = z.object({
  title: z.string().describe("The job title, or empty if this is not about a job"),
  employer: z.string().describe("The employer, or empty if it isn't named"),
  requirements: z.array(
    z.object({
      text: z.string().describe("One requirement, short, in the language of the posting"),
      kind: Importance.describe(
        "must: required. nice: an advantage or a plus. duty: what the job involves. trait: a personal quality",
      ),
      passage: z
        .string()
        .describe("The words of the posting that say so, copied exactly, or empty"),
    }),
  ),
});
export type TargetReading = z.infer<typeof TargetReading>;

/** How far an application has come. A job the user only added is "saved". */
export const ApplicationStatus = z.enum([
  "saved",
  "applied",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
]);
export type ApplicationStatus = z.infer<typeof ApplicationStatus>;

/** Where an application stands, and since which day. */
export const Application = z.object({
  status: ApplicationStatus,
  since: FullDate,
  /** The day the user applied; kept while the application moves on. */
  appliedOn: FullDate.optional(),
});
export type Application = z.infer<typeof Application>;
