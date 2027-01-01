/** Which fields each kind of entry has. The form and the list are built from this. */
import type { EntryKind } from "@cv/protocol";
import type { Messages } from "next-intl";

type FieldName = keyof Messages["Field"];

export interface FieldSpec {
  name: FieldName;
  type: "text" | "long" | "date" | "current" | "level";
  required?: true;
}

/** What surrounds the work: never shown as something the user did. */
const SETTING: FieldSpec[] = [
  { name: "context", type: "long" },
  { name: "tools", type: "text" },
];

const PERIOD: FieldSpec[] = [
  { name: "start", type: "date" },
  { name: "end", type: "date" },
  { name: "current", type: "current" },
];

export interface EntryFormSpec {
  fields: FieldSpec[];
  /** Whether it can say what the user did there. */
  statements: boolean;
}

export const ENTRY_FORMS: Record<EntryKind, EntryFormSpec> = {
  about: { fields: [], statements: true },
  job: {
    fields: [
      { name: "title", type: "text", required: true },
      { name: "employer", type: "text" },
      { name: "client", type: "text" },
      { name: "location", type: "text" },
      ...PERIOD,
      ...SETTING,
    ],
    statements: true,
  },
  education: {
    fields: [
      { name: "qualification", type: "text", required: true },
      { name: "institution", type: "text" },
      { name: "location", type: "text" },
      ...PERIOD,
    ],
    statements: true,
  },
  project: {
    fields: [
      { name: "name", type: "text", required: true },
      { name: "link", type: "text" },
      ...PERIOD,
      ...SETTING,
    ],
    statements: true,
  },
  skill: { fields: [{ name: "name", type: "text", required: true }], statements: false },
  language: {
    fields: [
      { name: "name", type: "text", required: true },
      { name: "level", type: "level" },
    ],
    statements: false,
  },
  certification: {
    fields: [
      { name: "name", type: "text", required: true },
      { name: "issuer", type: "text" },
      { name: "date", type: "date" },
    ],
    statements: false,
  },
  publication: {
    fields: [
      { name: "name", type: "text", required: true },
      { name: "venue", type: "text" },
      { name: "date", type: "date" },
      { name: "link", type: "text" },
    ],
    statements: false,
  },
};

/** The sections of the profile, in the order they are shown. */
export const ENTRY_KINDS = Object.keys(ENTRY_FORMS) as EntryKind[];
