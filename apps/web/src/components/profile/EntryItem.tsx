"use client";

import { api } from "@cv/backend/api";
import { answersOf } from "@cv/core";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { DeleteButton } from "@/components/DeleteButton";
import { Stronger } from "@/components/stronger/Stronger";
import { TextButton } from "@/components/TextButton";
import { describeEntry } from "@/lib/profile/describe-entry";
import { EntryForm } from "./EntryForm";
import { EntryText } from "./EntryText";
import type { SavedEntry } from "./EntrySection";

export function EntryItem({ saved }: { saved: SavedEntry }) {
  const t = useTranslations("Profile");
  const [editing, setEditing] = useState(false);
  const updateEntry = useMutation(api.profile.updateEntry);
  const deleteEntry = useMutation(api.profile.deleteEntry);
  const { details, statements } = saved.entry;
  const draft = { details, statements: statements.map(({ text }) => text) };
  const answers = new Map(
    statements.map((item) => [item.text, answersOf(item).map(({ answer }) => answer)]),
  );
  const { name } = describeEntry(details, { present: t("present"), about: t("about") });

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
    <li className="flex flex-wrap items-start justify-between gap-x-6 py-1">
      <EntryText
        draft={draft}
        answers={answers}
        action={(index) => {
          const statement = statements[index];
          return (
            statement && (
              <Stronger
                entryId={saved.id}
                statementId={statement.id}
                cvId={null}
                text={statement.text}
              />
            )
          );
        }}
      />
      <div className="flex gap-5">
        <TextButton aria-label={t("editNamed", { name })} onClick={() => setEditing(true)}>
          {t("edit")}
        </TextButton>
        <DeleteButton name={name} onDelete={() => deleteEntry({ id: saved.id })} />
      </div>
    </li>
  );
}
