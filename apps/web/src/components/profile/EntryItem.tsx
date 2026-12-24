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
import { EntryText } from "./EntryText";
import type { SavedEntry } from "./EntrySection";

export function EntryItem({ saved }: { saved: SavedEntry }) {
  const t = useTranslations("Profile");
  const [editing, setEditing] = useState(false);
  const updateEntry = useMutation(api.profile.updateEntry);
  const { details, statements } = saved.entry;
  const draft = { details, statements: statements.map(({ text }) => text) };
  const { name } = describeEntry(details, t("present"));

  if (editing) {
    return (
      <li>
        <EntryForm
          kind={details.kind}
          draft={draft}
          onSave={(changed) => updateEntry({ id: saved.id, draft: changed })}
          onClose={() => setEditing(false)}
        />
      </li>
    );
  }
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 py-2">
      <EntryText draft={draft} />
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
