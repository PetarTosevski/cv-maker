"use client";

import { api } from "@cv/backend/api";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { TextButton } from "@/components/TextButton";
import { describeEntry } from "@/lib/profile/describe-entry";
import { useSave } from "@/lib/profile/use-save";
import { EntryForm } from "./EntryForm";
import type { SavedEntry } from "./EntrySection";

export function EntryItem({ saved }: { saved: SavedEntry }) {
  const t = useTranslations("Profile");
  const tField = useTranslations("Field");
  const [editing, setEditing] = useState(false);
  const { details, statements } = saved.entry;
  const { name, place, dates } = describeEntry(details, t("present"));
  const level = details.kind === "language" ? details.level : undefined;
  const facts = [...place, level === "native" ? tField("native") : level, dates].filter(Boolean);

  if (editing) {
    return (
      <li>
        <EntryForm kind={details.kind} saved={saved} onClose={() => setEditing(false)} />
      </li>
    );
  }
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 py-2">
      <div className="min-w-0 max-w-prose flex-1 basis-64 py-2 break-words">
        <h3 className="font-medium">{name}</h3>
        {facts.length > 0 && <p className="text-muted">{facts.join(" · ")}</p>}
        {statements.length > 0 && (
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {statements.map((statement) => (
              <li key={statement.id}>{statement.text}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex gap-5">
        <TextButton aria-label={t("editNamed", { name })} onClick={() => setEditing(true)}>
          {t("edit")}
        </TextButton>
        <DeleteButton id={saved.id} name={name} />
      </div>
    </li>
  );
}

/** Asks once before deleting, in place. */
function DeleteButton({ id, name }: { id: SavedEntry["id"]; name: string }) {
  const t = useTranslations("Profile");
  const tProblem = useTranslations("Problem");
  const [asking, setAsking] = useState(false);
  const deleteEntry = useMutation(api.profile.deleteEntry);
  // On success the entry, and this button with it, disappears from the live list.
  const { busy, error, save } = useSave(() => undefined);

  if (!asking) {
    return (
      <TextButton aria-label={t("deleteNamed", { name })} onClick={() => setAsking(true)}>
        {t("delete")}
      </TextButton>
    );
  }
  return (
    <div role="group" aria-label={t("deleteNamed", { name })} className="flex flex-wrap gap-x-5">
      <span className="inline-flex min-h-11 items-center">{t("confirmDelete")}</span>
      <TextButton autoFocus disabled={busy} onClick={() => save(() => deleteEntry({ id }))}>
        {t("delete")}
      </TextButton>
      <TextButton onClick={() => setAsking(false)}>{t("cancel")}</TextButton>
      <ErrorMessage text={error && tProblem(error)} />
    </div>
  );
}
