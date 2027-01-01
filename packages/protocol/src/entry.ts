/** One thing in the master profile: a job, a degree, a skill and so on. */
import { z } from "zod";
import { endsBeforeStart, line, Link, PartialDate } from "./fields.ts";
import type { FieldProblem } from "./problems.ts";
import { Sources } from "./source.ts";

const NAME = 200;

const period = {
  start: PartialDate.optional(),
  end: PartialDate.optional(),
  /** Still going on. Then there is no end. */
  current: z.boolean().optional(),
};

/**
 * What surrounds the work, as opposed to what the user did: who the employer or
 * client is or what the project is, and the tools used there. They help to
 * match a job and are never shown as achievements.
 */
const setting = {
  context: line(1_500).optional(),
  tools: line(500).optional(),
};

const inOrder = (value: { start?: string | undefined; end?: string | undefined }) =>
  !endsBeforeStart(value.start, value.end);
const orderProblem = { path: ["end"], message: "END_BEFORE_START" satisfies FieldProblem };

/** Common European Framework levels, plus native. */
export const LanguageLevel = z.enum(["A1", "A2", "B1", "B2", "C1", "C2", "native"]);

export const EntryDetails = z.discriminatedUnion("kind", [
  /**
   * What the user says about themselves in general, one sentence per statement.
   * No CV prints it: it is evidence for a job, and the summary is written from it.
   */
  z.object({ kind: z.literal("about") }),
  z
    .object({
      kind: z.literal("job"),
      title: line(NAME),
      /** Absent for freelance and other work without one. */
      employer: line(NAME).optional(),
      /**
       * Whom the work was for, when the employer placed the user with a client.
       * Work for several clients of one employer is one job for each.
       */
      client: line(NAME).optional(),
      location: line(NAME).optional(),
      ...period,
      ...setting,
    })
    .refine(inOrder, orderProblem),
  z
    .object({
      kind: z.literal("education"),
      qualification: line(NAME),
      institution: line(NAME).optional(),
      location: line(NAME).optional(),
      ...period,
    })
    .refine(inOrder, orderProblem),
  z
    .object({
      kind: z.literal("project"),
      name: line(NAME),
      link: Link.optional(),
      ...period,
      ...setting,
    })
    .refine(inOrder, orderProblem),
  z.object({ kind: z.literal("skill"), name: line(NAME) }),
  z.object({
    kind: z.literal("language"),
    name: line(NAME),
    level: LanguageLevel.optional(),
  }),
  z.object({
    kind: z.literal("certification"),
    name: line(NAME),
    issuer: line(NAME).optional(),
    date: PartialDate.optional(),
  }),
  z.object({
    kind: z.literal("publication"),
    name: line(500),
    /** The journal, conference or publisher. */
    venue: line(NAME).optional(),
    date: PartialDate.optional(),
    link: Link.optional(),
  }),
]);
export type EntryDetails = z.infer<typeof EntryDetails>;
export const EntryKind = z.enum([
  "about",
  "job",
  "education",
  "project",
  "skill",
  "language",
  "certification",
  "publication",
] satisfies EntryDetails["kind"][]);
export type EntryKind = EntryDetails["kind"];

const StatementText = line(1_000);
const TOO_MANY = "TOO_MANY" satisfies FieldProblem;

/** What the user fills in. Sources and ids are added when it is saved. */
export const EntryDraft = z.object({
  details: EntryDetails,
  /** What the user did or achieved, one fact each. */
  statements: z.array(StatementText).max(40, TOO_MANY),
});
export type EntryDraft = z.infer<typeof EntryDraft>;

export const Statement = z.object({
  id: z.string().min(1),
  text: StatementText,
  sources: Sources,
});
export type Statement = z.infer<typeof Statement>;

export const Entry = z.object({
  details: EntryDetails,
  /** The sources of `details`; each statement has its own. */
  sources: Sources,
  statements: z.array(Statement).max(40, TOO_MANY),
});
export type Entry = z.infer<typeof Entry>;
