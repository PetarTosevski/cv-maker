import { factsOf, type ProfileEntries } from "@cv/core";
import type { Refs } from "./refs.ts";

/** The profile as text, every entry and statement with its short name. */
export function describeEntries(entries: ProfileEntries, refs: Refs): string {
  return entries
    .map(({ id, entry }) => {
      const { kind, ...details } = entry.details;
      const facts = Object.entries(details)
        .filter(([, value]) => value !== undefined)
        .map(([name, value]) => `${name}: ${String(value)}`)
        .join("; ");
      const lines = entry.statements.map((s) => `  ${refs.ref("S", s.id)}: ${factsOf(s)}`);
      return [`${refs.ref("E", id)} (${kind}) ${facts}`, ...lines].join("\n");
    })
    .join("\n");
}
