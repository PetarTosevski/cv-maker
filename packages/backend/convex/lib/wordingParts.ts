/** Changing one text of a CV. */
import { CONTACT, heading, headingOf } from "@cv/core";
import type { ProfileSnapshot, WordedText, Wording } from "@cv/protocol";
import { v, type Infer } from "convex/values";

export const WordingPart = v.union(
  v.object({ kind: v.literal("summary") }),
  v.object({ kind: v.literal("statement"), id: v.string() }),
  v.object({
    kind: v.literal("heading"),
    id: v.string(),
    field: v.union(
      v.literal("title"),
      v.literal("place"),
      v.literal("location"),
      v.literal("client"),
      v.literal("context"),
    ),
  }),
);
type Part = Infer<typeof WordingPart>;
type Change = { kind: "own"; text: string } | { kind: "confirm" } | { kind: "original" };

export function rewordPart(
  wording: Wording,
  snapshot: ProfileSnapshot,
  part: Part,
  change: Change,
): Wording {
  const apply = (now: WordedText, original: string | undefined): WordedText => {
    if (change.kind === "own") return { text: change.text.trim(), status: "own" };
    if (change.kind === "confirm") return { text: now.text, status: "confirmed" };
    return original === undefined ? now : { text: original, status: "original" };
  };
  if (part.kind === "summary") {
    // The summary has no original: without it, the CV simply starts with the work.
    if (change.kind === "original") return { ...wording, summary: null };
    const now = wording.summary ?? { text: "", status: "own" as const };
    return change.kind === "confirm" && wording.summary === null
      ? wording
      : { ...wording, summary: apply(now, undefined) };
  }
  if (part.kind === "statement") {
    const original = snapshot.entries
      .flatMap(({ entry }) => entry.statements)
      .find(({ id }) => id === part.id)?.text;
    return {
      ...wording,
      statements: wording.statements.map((item) =>
        item.id === part.id ? { ...item, worded: apply(item.worded, original) } : item,
      ),
    };
  }
  if (part.field === "context") return rewordContext(wording, snapshot, part.id, change);
  const { field } = part;
  const original = ownHeading(snapshot, part.id)?.[field];
  return {
    ...wording,
    headings: wording.headings.map((item) => {
      const now = item[field];
      return item.id === part.id && now ? { ...item, [field]: apply(now, original) } : item;
    }),
  };
}

/**
 * The line about an employer, client or project. The profile's description is
 * too long to print, so "the original" is no line at all, and the user can
 * write one where there is none.
 */
function rewordContext(
  wording: Wording,
  { entries }: ProfileSnapshot,
  id: string,
  change: Change,
): Wording {
  const kind = entries.find((item) => item.id === id)?.entry.details.kind;
  if (kind !== "job" && kind !== "project") return wording;
  return {
    ...wording,
    headings: wording.headings.map((item) => {
      if (item.id !== id) return item;
      const { context, ...rest } = item;
      if (change.kind === "original") return rest;
      if (change.kind === "own")
        return { ...rest, context: { text: change.text.trim(), status: "own" } };
      return context ? { ...rest, context: { text: context.text, status: "confirmed" } } : item;
    }),
  };
}

function ownHeading({ contact, entries }: ProfileSnapshot, id: string) {
  if (id === CONTACT) {
    return contact && heading(contact.fullName, contact.headline, contact.location);
  }
  const found = entries.find((item) => item.id === id);
  return found && headingOf(found.entry);
}
