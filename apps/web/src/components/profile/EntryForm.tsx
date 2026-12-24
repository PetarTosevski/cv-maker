"use client";

import { api } from "@cv/backend/api";
import type { EntryKind } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { TextArea } from "@/components/TextField";
import { ENTRY_FORMS } from "@/lib/profile/entry-fields";
import { readEntryForm, type Problems } from "@/lib/profile/read-form";
import { useSave } from "@/lib/profile/use-save";
import { EntryField } from "./EntryField";
import type { SavedEntry } from "./EntrySection";
import { FormActions } from "./FormActions";

/** Adds an entry, or changes the one in `saved`. */
export function EntryForm({
  kind,
  saved,
  onClose,
}: {
  kind: EntryKind;
  saved: SavedEntry | null;
  onClose: () => void;
}) {
  const tKind = useTranslations("EntryKind");
  const tField = useTranslations("Field");
  const tProblem = useTranslations("Problem");
  const addEntry = useMutation(api.profile.addEntry);
  const updateEntry = useMutation(api.profile.updateEntry);
  const { busy, error, save } = useSave(onClose);
  const [problems, setProblems] = useState<Problems>({});
  // One id for as long as the form is open, so saving twice adds one entry.
  const [requestId] = useState(() => crypto.randomUUID());
  const { fields, statements } = ENTRY_FORMS[kind];
  const values: Record<string, unknown> = saved?.entry.details ?? {};

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const result = readEntryForm(kind, new FormData(form));
    setProblems(result.ok ? {} : result.problems);
    if (!result.ok) {
      const first = [...fields.map((field) => field.name), "statements"].find(
        (name) => result.problems[name] !== undefined,
      );
      const field = first === undefined ? null : form.elements.namedItem(first);
      if (field instanceof HTMLElement) field.focus();
      return;
    }
    const draft = result.value;
    await save(() =>
      saved ? updateEntry({ id: saved.id, draft }) : addEntry({ requestId, draft }),
    );
  }

  return (
    <form onSubmit={submit} noValidate aria-label={tKind(kind)} className="max-w-xl pb-6">
      {fields.map((spec, index) => (
        <EntryField
          key={spec.name}
          spec={spec}
          value={values[spec.name]}
          problem={problems[spec.name]}
          autoFocus={index === 0}
        />
      ))}
      {statements && (
        <TextArea
          label={tField("statements")}
          hint={tField("statementsHint")}
          problem={problems.statements && tProblem(problems.statements)}
          name="statements"
          rows={6}
          defaultValue={saved?.entry.statements.map(({ text }) => text).join("\n")}
        />
      )}
      <FormActions busy={busy} error={error} onCancel={onClose} />
    </form>
  );
}
