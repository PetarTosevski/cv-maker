"use client";

import type { EntryDraft, EntryKind } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { TextArea } from "@/components/TextField";
import { ENTRY_FORMS } from "@/lib/profile/entry-fields";
import { readEntryForm, type Problems } from "@/lib/profile/read-form";
import { useSave } from "@/lib/use-save";
import { EntryField } from "./EntryField";
import { FormActions } from "@/components/FormActions";

/** The fields of one entry, empty or filled in from `draft`. The caller decides where it goes. */
export function EntryForm({
  kind,
  draft,
  onSave,
  onClose,
}: {
  kind: EntryKind;
  draft: EntryDraft | null;
  onSave: (draft: EntryDraft) => Promise<unknown>;
  onClose: () => void;
}) {
  const tKind = useTranslations("EntryKind");
  const tField = useTranslations("Field");
  const tProblem = useTranslations("Problem");
  const { busy, error, save } = useSave(onClose);
  const [problems, setProblems] = useState<Problems>({});
  const { fields, statements } = ENTRY_FORMS[kind];
  const values: Record<string, unknown> = draft?.details ?? {};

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
    await save(() => onSave(result.value));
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
          label={tField(kind === "about" ? "aboutStatements" : "statements")}
          hint={tField(kind === "about" ? "aboutHint" : "statementsHint")}
          problem={problems.statements && tProblem(problems.statements)}
          name="statements"
          rows={6}
          defaultValue={draft?.statements.join("\n")}
        />
      )}
      <FormActions busy={busy} error={error} onCancel={onClose} />
    </form>
  );
}
