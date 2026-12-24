"use client";

import type { Id } from "@cv/backend/data-model";
import { compareEntries } from "@cv/core";
import type { Entry, EntryKind } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { TextButton } from "@/components/TextButton";
import { EntryForm } from "./EntryForm";
import { EntryItem } from "./EntryItem";
import { Section } from "./Section";

export interface SavedEntry {
  id: Id<"profileEntries">;
  entry: Entry;
}

export function EntrySection({ kind, entries }: { kind: EntryKind; entries: SavedEntry[] }) {
  const t = useTranslations("Profile");
  const tKind = useTranslations("EntryKind");
  const [adding, setAdding] = useState(false);
  const sorted = entries.toSorted((a, b) => compareEntries(a.entry.details, b.entry.details));

  return (
    <Section
      title={tKind(kind)}
      action={
        !adding && (
          <TextButton aria-label={`${t("add")}: ${tKind(kind)}`} onClick={() => setAdding(true)}>
            {t("add")}
          </TextButton>
        )
      }
    >
      {adding && <EntryForm kind={kind} saved={null} onClose={() => setAdding(false)} />}
      <ul>
        {sorted.map((saved) => (
          <EntryItem key={saved.id} saved={saved} />
        ))}
      </ul>
    </Section>
  );
}
