import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { zodToConvex } from "convex-helpers/server/zod4";
import { v } from "convex/values";
import { AI_TASKS } from "@cv/core";
import {
  Application,
  ContactDraft,
  CoverLetter,
  CvLanguage,
  CvExtras,
  CvLayout,
  Entry,
  ImportProposal,
  Match,
  Overrides,
  LineQuestion,
  ProfileQuestion,
  ProfileSnapshot,
  Sources,
  TargetBrief,
  TargetCountry,
  TargetInput,
  Wording,
  WritingStyle,
} from "@cv/protocol";
import { interviewState } from "./lib/interviewState";

export default defineSchema({
  ...authTables,

  /**
   * The master profile, one row per job, degree, skill and so on. Tailored CVs
   * choose from it and never change it. `schemaVersion` is for later changes of
   * shape: widen, migrate, narrow.
   */
  profileEntries: defineTable({
    ownerId: v.id("users"),
    schemaVersion: v.literal(1),
    /** Made by the form that added the entry, so a double click adds it once. */
    requestId: v.string(),
    entry: zodToConvex(Entry),
  }).index("by_owner", ["ownerId"]),

  /** The top of the CV, at most one row per account. */
  profileContacts: defineTable({
    ownerId: v.id("users"),
    schemaVersion: v.literal(1),
    contact: zodToConvex(ContactDraft),
    sources: zodToConvex(Sources),
  }).index("by_owner", ["ownerId"]),

  /**
   * An uploaded CV on its way into the profile, at most one per account. The
   * file is deleted as soon as it is read; the row goes when the user decides,
   * or after a week.
   */
  cvImports: defineTable({
    ownerId: v.id("users"),
    schemaVersion: v.literal(1),
    /** Made by the upload form, so a double click reads (and pays for) a CV once. */
    requestId: v.string(),
    state: v.union(
      // An uploaded file, or what the user wrote about their experience.
      v.object({
        kind: v.literal("reading"),
        file: v.optional(v.id("_storage")),
        story: v.optional(v.string()),
      }),
      v.object({ kind: v.literal("failed"), code: v.string() }),
      v.object({ kind: v.literal("ready"), proposal: zodToConvex(ImportProposal) }),
    ),
  }).index("by_owner", ["ownerId"]),

  /**
   * The positions a user wants to apply for. `input` stays, so a position can be
   * read again and a tailored CV can go back to the posting's own words.
   */
  targets: defineTable({
    ownerId: v.id("users"),
    schemaVersion: v.literal(1),
    /** Made by the form, so a double click adds a position once. */
    requestId: v.string(),
    country: zodToConvex(TargetCountry),
    cvLanguage: zodToConvex(CvLanguage),
    input: zodToConvex(TargetInput),
    /** The ad it came from, if it was found with the job search. */
    link: v.optional(v.string()),
    /** Where the application stands. A job without one is only saved. */
    application: v.optional(zodToConvex(Application)),
    /** Counts the readings, so a late answer of an earlier one is ignored. */
    attempt: v.number(),
    state: v.union(
      v.object({ kind: v.literal("reading") }),
      v.object({ kind: v.literal("failed"), code: v.string() }),
      v.object({ kind: v.literal("ready"), brief: zodToConvex(TargetBrief) }),
    ),
  }).index("by_owner", ["ownerId"]),

  /**
   * What the AI calls used, added up per day, kind of call and model. Nothing
   * here belongs to an account.
   */
  aiUsage: defineTable({
    day: v.string(),
    task: v.union(...AI_TASKS.map((name) => v.literal(name))),
    model: v.string(),
    calls: v.number(),
    input: v.number(),
    output: v.number(),
  }).index("by_day", ["day", "task", "model"]),

  /**
   * One CV per job. It works on a copy of the profile and the job as they were,
   * so later edits don't change a CV behind the user's back. What to keep and
   * why is worked out from `matches` and `overrides` each time, never stored.
   */
  tailoredCvs: defineTable({
    ownerId: v.id("users"),
    targetId: v.id("targets"),
    schemaVersion: v.literal(1),
    snapshot: zodToConvex(ProfileSnapshot),
    country: zodToConvex(TargetCountry),
    cvLanguage: zodToConvex(CvLanguage),
    brief: zodToConvex(TargetBrief),
    /** The day it was made, for "still going on" and "long ago". */
    madeOn: v.string(),
    matches: v.union(v.array(zodToConvex(Match)), v.null()),
    overrides: zodToConvex(Overrides),
    wording: v.union(zodToConvex(Wording), v.null()),
    /** Absent means classic: CVs made before there was a choice. */
    layout: v.optional(zodToConvex(CvLayout)),
    /** Absent means none of them. */
    extras: v.optional(zodToConvex(CvExtras)),
    /** Absent means automatic, for the same reason. */
    style: v.optional(zodToConvex(WritingStyle)),
    /** Counts the runs, so a late answer of an earlier one is ignored. */
    attempt: v.number(),
    state: v.union(
      v.object({ kind: v.literal("working") }),
      v.object({ kind: v.literal("failed"), code: v.string() }),
      v.object({ kind: v.literal("ready") }),
    ),
    /** The cover letter that goes with this CV, once the user has asked for one. */
    letter: v.optional(
      v.object({
        attempt: v.number(),
        state: v.union(
          v.object({ kind: v.literal("working") }),
          v.object({ kind: v.literal("failed"), code: v.string() }),
          v.object({ kind: v.literal("ready"), letter: zodToConvex(CoverLetter) }),
        ),
      }),
    ),
  })
    .index("by_owner", ["ownerId"])
    .index("by_target", ["targetId"]),

  /**
   * The user's photo, made small by the browser, which also removes where it was
   * taken. Kept here and not in file storage, whose links work for anyone.
   */
  profilePhotos: defineTable({
    ownerId: v.id("users"),
    schemaVersion: v.literal(1),
    jpeg: v.bytes(),
  }).index("by_owner", ["ownerId"]),

  /** Questions about the user's profile, one row per account. */
  profileQuestions: defineTable({
    ownerId: v.id("users"),
    schemaVersion: v.literal(1),
    language: zodToConvex(CvLanguage),
    /** Still to be answered. */
    questions: v.array(zodToConvex(ProfileQuestion)),
    /** Lines the user doesn't want to be asked about again. */
    skipped: v.array(v.string()),
    attempt: v.number(),
    state: v.union(
      v.object({ kind: v.literal("working") }),
      v.object({ kind: v.literal("failed"), code: v.string() }),
      v.object({ kind: v.literal("ready") }),
    ),
  }).index("by_owner", ["ownerId"]),

  /** The line being made stronger, one per account. */
  lineInterviews: defineTable({
    ownerId: v.id("users"),
    schemaVersion: v.literal(1),
    entryId: v.string(),
    statementId: v.string(),
    /** The CV whose wording is made stronger. Null for the profile itself. */
    cvId: v.union(v.id("tailoredCvs"), v.null()),
    language: zodToConvex(CvLanguage),
    /** Every question so far, answered or not. */
    asked: v.array(zodToConvex(LineQuestion)),
    rounds: v.number(),
    attempt: v.number(),
    state: interviewState,
  }).index("by_owner", ["ownerId"]),

  /** Local test backend only: sign-in codes stored instead of emailed. */
  testCodes: defineTable({ email: v.string(), code: v.string() }).index("by_email", ["email"]),
});
