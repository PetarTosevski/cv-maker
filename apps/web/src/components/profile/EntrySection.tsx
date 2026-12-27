"use client";

import type { Id } from "@cv/backend/data-model";
import { compareEntries } from "@cv/core";
import type { Entry, EntryKind } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Sheet } from "@/components/Sheet";
import { EntryItem } from "./EntryItem";
import { NewEntryForm } from "./NewEntryForm";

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
    <Sheet
      id={kind}
      title={tKind(kind)}
      action={
        !adding && (
          <Button aria-label={`${t("add")}: ${tKind(kind)}`} onClick={() => setAdding(true)}>
            {t("add")}
          </Button>
        )
      }
    >
      {adding && <NewEntryForm kind={kind} onClose={() => setAdding(false)} />}
      {sorted.length === 0 && !adding && <p className="mt-2 text-ink-quiet">{t("empty")}</p>}
      <ul className="divide-y divide-rule-soft">
        {sorted.map((saved) => (
          <EntryItem key={saved.id} saved={saved} />
        ))}
      </ul>
    </Sheet>
  );
}
