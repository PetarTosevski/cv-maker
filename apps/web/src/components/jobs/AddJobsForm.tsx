"use client";

import { api } from "@cv/backend/api";
import { useAction, useMutation } from "convex/react";
import { useLocale, useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { Annotated, Note } from "@/components/Annotated";
import { ErrorMessage } from "@/components/ErrorMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { TextArea, TextField } from "@/components/TextField";
import {
  readJobLink,
  readNewJobs,
  readSettings,
  type JobProblem,
  type JobSource,
} from "@/lib/jobs/read-form";
import { useSave } from "@/lib/use-save";
import { SettingsFields } from "./SettingsFields";

const FIELD = { posting: "posting", link: "link", title: "titles" } as const;

/** Adds one posting, pasted or from a link, or several job titles at once. Stays open for the next one. */
export function AddJobsForm() {
  const t = useTranslations("Jobs");
  const tProblem = useTranslations("Problem");
  const locale = useLocale();
  const add = useMutation(api.targets.add);
  const addLink = useAction(api.postingLink.add);
  const [kind, setKind] = useState<JobSource>("posting");
  const [problem, setProblem] = useState<JobProblem>();
  // One id until the jobs are added, so a double click adds them once.
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const { busy, error, save } = useSave(() => setRequestId(crypto.randomUUID()), { reuse: true });

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const result = kind === "link" ? readJobLink(data) : readNewJobs(kind, data);
    setProblem(result.ok ? undefined : result.problems[FIELD[kind]]);
    const field = form.elements.namedItem(FIELD[kind]);
    if (!(field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement)) return;
    if (!result.ok) {
      field.focus();
      return;
    }
    await save(async () => {
      const common = { requestId, ...readSettings(data) };
      if (typeof result.value === "string") await addLink({ ...common, link: result.value });
      else await add({ ...common, inputs: result.value });
      // Country and language stay: the next job is often for the same place.
      field.value = "";
    });
  }

  return (
    <Annotated
      note={
        <>
          <Note>{t("languageNote")}</Note>
          <Note>{t("privacy")}</Note>
        </>
      }
    >
      <form
        onSubmit={submit}
        noValidate
        aria-label={t("add")}
        className="border border-rule-soft bg-paper p-4 sm:p-6"
      >
        <h2 className="type-heading">{t("add")}</h2>
        <fieldset className="mt-3">
          <legend className="font-semibold">{t("kind")}</legend>
          <div className="flex flex-wrap gap-x-6">
            {(["posting", "link", "title"] as const).map((option) => (
              <label key={option} className="flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  name="kind"
                  value={option}
                  checked={kind === option}
                  onChange={() => {
                    setKind(option);
                    setProblem(undefined);
                  }}
                  className="size-6 accent-pencil"
                />
                {t(FIELD[option])}
              </label>
            ))}
          </div>
        </fieldset>
        {kind === "posting" ? (
          <TextArea
            key="posting"
            label={t("postingLabel")}
            hint={t("postingHint")}
            problem={problem && tProblem(problem)}
            name="posting"
            rows={8}
          />
        ) : kind === "link" ? (
          <TextField
            key="link"
            label={t("linkLabel")}
            hint={t("linkHint")}
            problem={problem && tProblem(problem)}
            name="link"
            type="url"
            inputMode="url"
            autoComplete="off"
          />
        ) : (
          <TextArea
            key="titles"
            label={t("titlesLabel")}
            hint={t("titlesHint")}
            problem={problem && tProblem(problem)}
            name="titles"
            rows={4}
          />
        )}
        <SettingsFields
          country={locale === "mk" ? "MK" : "GB"}
          cvLanguage={locale === "mk" ? "mk" : "en"}
        />
        <ErrorMessage text={error && tProblem(error)} />
        <SubmitButton busy={busy}>
          {busy ? t(kind === "link" ? "opening" : "adding") : t("submit")}
        </SubmitButton>
      </form>
    </Annotated>
  );
}
