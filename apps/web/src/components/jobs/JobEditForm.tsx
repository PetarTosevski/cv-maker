"use client";

import { api } from "@cv/backend/api";
import type { Importance, TargetBrief } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { FormActions } from "@/components/FormActions";
import { TextArea, TextField } from "@/components/TextField";
import { readJobEdit, readSettings, type JobProblem } from "@/lib/jobs/read-form";
import { useSave } from "@/lib/use-save";
import type { Job } from "./JobsPage";
import { SettingsFields } from "./SettingsFields";

export function JobEditForm({
  job,
  brief,
  onClose,
}: {
  job: Job;
  brief: TargetBrief;
  onClose: () => void;
}) {
  const t = useTranslations("Jobs");
  const tProblem = useTranslations("Problem");
  const edit = useMutation(api.targets.edit);
  const { busy, error, save } = useSave(onClose);
  const [problems, setProblems] = useState<Partial<Record<string, JobProblem>>>({});
  const show = (name: string) => {
    const problem = problems[name];
    return problem && tProblem(problem);
  };
  const linesOf = (importance: Importance) =>
    brief.requirements
      .filter((item) => item.importance === importance)
      .map(({ text }) => text)
      .join("\n");

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const result = readJobEdit(data);
    setProblems(result.ok ? {} : result.problems);
    if (!result.ok) {
      const field = form.elements.namedItem(Object.keys(result.problems)[0] ?? "");
      if (field instanceof HTMLElement) field.focus();
      return;
    }
    await save(() => edit({ id: job.id, ...readSettings(data), edit: result.value }));
  }

  return (
    <form onSubmit={submit} noValidate aria-label={brief.title} className="max-w-xl">
      <TextField
        label={t("jobTitle")}
        name="title"
        defaultValue={brief.title}
        problem={show("title")}
        autoFocus
        required
      />
      <TextField
        label={t("employer")}
        name="employer"
        defaultValue={brief.employer}
        problem={show("employer")}
      />
      <TextArea
        label={t("must")}
        hint={t("onePerLine")}
        name="must"
        rows={6}
        defaultValue={linesOf("must")}
        problem={show("must")}
      />
      <TextArea
        label={t("nice")}
        hint={t("onePerLine")}
        name="nice"
        rows={4}
        defaultValue={linesOf("nice")}
        problem={show("nice")}
      />
      <TextArea
        label={t("duty")}
        hint={t("onePerLine")}
        name="duty"
        rows={4}
        defaultValue={linesOf("duty")}
        problem={show("duty")}
      />
      <TextArea
        label={t("trait")}
        hint={t("traitNote")}
        name="trait"
        rows={3}
        defaultValue={linesOf("trait")}
        problem={show("trait")}
      />
      <SettingsFields country={job.country} cvLanguage={job.cvLanguage} />
      <FormActions busy={busy} error={error} onCancel={onClose} />
    </form>
  );
}
