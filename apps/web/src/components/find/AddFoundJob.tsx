"use client";

import { api } from "@cv/backend/api";
import type { FoundJob, SearchCountry, TargetInput } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useLocale, useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { TextArea } from "@/components/TextField";
import { SettingsFields } from "@/components/jobs/SettingsFields";
import { readNewJobs, readSettings, type JobProblem } from "@/lib/jobs/read-form";
import { useSave } from "@/lib/use-save";

/** Adds a found job with the text of its ad, which only the user can copy. */
export function AddFoundJob({
  job,
  country,
  onAdded,
  onCancel,
}: {
  job: FoundJob;
  country: SearchCountry;
  onAdded: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("Find");
  const tProfile = useTranslations("Profile");
  const tProblem = useTranslations("Problem");
  const locale = useLocale();
  const add = useMutation(api.targets.add);
  const { busy, error, save } = useSave(onAdded);
  const [problem, setProblem] = useState<JobProblem>();
  const [requestId] = useState(() => crypto.randomUUID());

  const send = (form: HTMLFormElement, inputs: TargetInput[]) =>
    save(() => add({ requestId, ...readSettings(new FormData(form)), inputs, link: job.link }));

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const result = readNewJobs("posting", new FormData(form));
    setProblem(result.ok ? undefined : result.problems.posting);
    if (result.ok) void send(form, result.value);
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label={t("chooseNamed", { title: job.title })}
      className="max-w-2xl"
    >
      <TextArea
        label={t("pasteLabel")}
        hint={t("pasteHint")}
        problem={problem && tProblem(problem)}
        name="posting"
        rows={6}
        autoFocus
      />
      <SettingsFields country={country} cvLanguage={locale === "mk" ? "mk" : "en"} />
      <ErrorMessage text={error && tProblem(error)} />
      <div className="flex flex-wrap gap-x-3">
        <SubmitButton busy={busy}>{t("add")}</SubmitButton>
        <Button
          className="mt-5"
          disabled={busy}
          onClick={(event) => {
            const { form } = event.currentTarget;
            if (form) void send(form, [{ kind: "title", title: job.title.slice(0, 200) }]);
          }}
        >
          {t("onlyTitle")}
        </Button>
        <Button className="mt-5" disabled={busy} onClick={onCancel}>
          {tProfile("cancel")}
        </Button>
      </div>
      <p className="mt-1 text-sm text-ink-quiet">{t("onlyTitleHint")}</p>
    </form>
  );
}
