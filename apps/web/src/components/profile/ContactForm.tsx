"use client";

import { api } from "@cv/backend/api";
import type { ContactDraft } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { TextField } from "@/components/TextField";
import { readContactForm, type Problems } from "@/lib/profile/read-form";
import { useSave } from "@/lib/use-save";
import { FormActions } from "@/components/FormActions";

const FIELDS = [
  { name: "fullName", autoComplete: "name" },
  { name: "headline", autoComplete: "organization-title" },
  { name: "email", autoComplete: "email" },
  { name: "phone", autoComplete: "tel" },
  { name: "location", autoComplete: "off" },
  { name: "link", autoComplete: "url" },
  { name: "link2", autoComplete: "url" },
  { name: "birthDate", autoComplete: "bday", type: "date" },
] as const satisfies readonly {
  name: keyof ContactDraft;
  autoComplete: string;
  type?: string;
}[];

export function ContactForm({
  values,
  onClose,
}: {
  values: Partial<ContactDraft>;
  onClose: () => void;
}) {
  const t = useTranslations("Profile");
  const tField = useTranslations("Field");
  const tProblem = useTranslations("Problem");
  const saveContact = useMutation(api.profile.saveContact);
  const { busy, error, save } = useSave(onClose);
  const [problems, setProblems] = useState<Problems>({});

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const result = readContactForm(new FormData(form));
    setProblems(result.ok ? {} : result.problems);
    if (!result.ok) {
      const first = FIELDS.find(({ name }) => result.problems[name] !== undefined);
      const field = first && form.elements.namedItem(first.name);
      if (field instanceof HTMLElement) field.focus();
      return;
    }
    await save(() => saveContact({ contact: result.value }));
  }

  return (
    <form onSubmit={submit} noValidate aria-label={t("contact")} className="max-w-xl pb-6">
      {FIELDS.map(({ name, autoComplete, ...field }) => {
        const problem = problems[name];
        return (
          <TextField
            key={name}
            label={name === "fullName" ? tField(name) : `${tField(name)} (${tField("optional")})`}
            problem={problem && tProblem(problem)}
            hint={name === "birthDate" ? tField("birthDateHint") : undefined}
            name={name}
            {...field}
            autoComplete={autoComplete}
            defaultValue={values[name]}
            required={name === "fullName"}
            autoFocus={name === "fullName"}
          />
        );
      })}
      <FormActions busy={busy} error={error} onCancel={onClose} />
    </form>
  );
}
