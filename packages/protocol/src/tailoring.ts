/** The parts of a tailored CV: what supports what, what was decided and why, and the wording. */
import { z } from "zod";
import { ContactDraft } from "./contact.ts";
import { Entry } from "./entry.ts";

const id = z.string().min(1);

/** An experience that supports a requirement. */
export const Match = z.object({
  requirementId: id,
  entryId: id,
  /** The statement that shows it, or absent when the entry itself does. */
  statementId: id.optional(),
  /** Shows it clearly, or only something related that carries over. */
  strength: z.enum(["strong", "partial"]),
});
export type Match = z.infer<typeof Match>;

export const Decision = z.enum(["keep", "shorten", "drop"]);
export type Decision = z.infer<typeof Decision>;

/** Why something was kept, shortened or dropped. The app turns it into a sentence. */
export const Reason = z.discriminatedUnion("kind", [
  /** The best proof of these requirements. */
  z.object({ kind: z.literal("PROVES"), requirementIds: z.array(id) }),
  /** The same, although it ended long ago. */
  z.object({ kind: z.literal("PROVES_OLD"), requirementIds: z.array(id) }),
  /** Related experience that carries over to these requirements. */
  z.object({ kind: z.literal("PARTLY"), requirementIds: z.array(id) }),
  /** Another entry shows the same better or more recently. */
  z.object({ kind: z.literal("REPEATED"), requirementIds: z.array(id), byEntryId: id }),
  /** Supports nothing, but dropping it would leave a gap this long. */
  z.object({ kind: z.literal("GAP"), months: z.number() }),
  /** Supports nothing, but employers expect to see the latest job. */
  z.object({ kind: z.literal("RECENT") }),
  /** Education and languages are always listed. */
  z.object({ kind: z.literal("ALWAYS") }),
  /** Supports nothing, but there is room for it. */
  z.object({ kind: z.literal("ROOM") }),
  /** Supports none of the requirements. */
  z.object({ kind: z.literal("NO_MATCH") }),
  /** Left out to keep the CV within this many pages. */
  z.object({ kind: z.literal("NO_ROOM"), pages: z.number() }),
  /** This layout lists everything. */
  z.object({ kind: z.literal("COMPLETE") }),
  /** The user decided. */
  z.object({ kind: z.literal("USER") }),
]);
export type Reason = z.infer<typeof Reason>;

export const PlanItem = z.object({
  entryId: id,
  decision: Decision,
  reason: Reason,
  /** The statements to show, most relevant first. */
  statementIds: z.array(id),
  leftOut: z.array(
    z.object({ statementId: id, reason: z.enum(["NO_MATCH", "REPEATED", "NO_ROOM"]) }),
  ),
});
export type PlanItem = z.infer<typeof PlanItem>;

export const CvPlan = z.object({
  items: z.array(PlanItem),
  /** Requirements nothing in the CV supports. */
  unmetIds: z.array(id),
  /** Requirements the CV shows only something related for. */
  partlyIds: z.array(id),
  /** Null when the CV should be complete, however long. */
  maxPages: z.number().nullable(),
});
export type CvPlan = z.infer<typeof CvPlan>;

export const FitLevel = z.enum(["strong", "good", "partial", "weak"]);
export type FitLevel = z.infer<typeof FitLevel>;

const Shown = z.object({ shown: z.number(), partly: z.number(), total: z.number() });

/** How far a CV shows what the job asks for. Not a chance of getting it. */
export const JobFit = z.object({
  level: FitLevel,
  must: Shown,
  /** Nice to have, and duties of the job. */
  other: Shown,
  /** Some of it is only assumed to be asked for. */
  assumed: z.boolean(),
});
export type JobFit = z.infer<typeof JobFit>;

/** What each one means is in `core/cv-layouts.ts`. All keep dated jobs. */
export const CvLayout = z.enum([
  "classic",
  "hybrid",
  "student",
  "technical",
  "academic",
  "europass",
]);
export type CvLayout = z.infer<typeof CvLayout>;

/** Personal details for one CV. They count only where the country allows them. */
export const CvExtras = z.object({
  photo: z.boolean(),
  birthDate: z.boolean(),
  privacyLine: z.boolean(),
});
export type CvExtras = z.infer<typeof CvExtras>;

/**
 * How the lines are built. XYZ: achieved X, measured by Y, by doing Z. CAR:
 * context, action, result. Auto picks what each line has the facts for.
 */
export const WritingStyle = z.enum(["auto", "xyz", "car"]);
export type WritingStyle = z.infer<typeof WritingStyle>;

/** The user's own choices, by entry. They beat the rules. */
export const Overrides = z.array(z.object({ entryId: id, decision: Decision }));
export type Overrides = z.infer<typeof Overrides>;

export const WordedText = z.object({
  text: z.string().min(1).max(1_500),
  /**
   * original: the profile's own words. reworded: changed, and nothing was found
   * to be added. check: may say more than the profile, so the user must decide.
   * confirmed: the user said it is true. own: the user wrote it.
   */
  status: z.enum(["original", "reworded", "check", "confirmed", "own"]),
  /** With `check`: the words that nothing in the profile supports. */
  added: z.string().optional(),
});
export type WordedText = z.infer<typeof WordedText>;

/** The name of an entry in the language of the CV. */
export const WordedHeading = z.object({
  id,
  title: WordedText,
  place: WordedText.optional(),
  location: WordedText.optional(),
  /** The client a job was done for, if the profile names one. */
  client: WordedText.optional(),
  /** One short line on who the employer or client is, or what the project is. */
  context: WordedText.optional(),
});
export type WordedHeading = z.infer<typeof WordedHeading>;

export const Wording = z.object({
  summary: WordedText.nullable(),
  headings: z.array(WordedHeading),
  statements: z.array(z.object({ id, worded: WordedText })),
});
export type Wording = z.infer<typeof Wording>;

export const ProfileSnapshot = z.object({
  contact: ContactDraft.nullable(),
  entries: z.array(z.object({ id, entry: Entry })),
});
export type ProfileSnapshot = z.infer<typeof ProfileSnapshot>;
