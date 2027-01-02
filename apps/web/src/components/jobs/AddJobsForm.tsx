"use client";

import { api } from "@cv/backend/api";
import type { TargetCountry } from "@cv/protocol";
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
import { saveErrorKey } from "@/lib/save-error";
import { useSave } from "@/lib/use-save";
import { SettingsFields } from "./SettingsFields";

const FIELD = { posting: "posting", link: "link", title: "titles" } as const;

/**
 * Adds one posting, pasted or from a link, or several job titles at once. Stays
 * open for the next one. A link whose page can't be read gets a box for the
 * posting's text, and the link is kept with the job.
 */
export function AddJobsForm({
  startWith = "posting",
  country,
  onAdded,
}: {
  startWith?: JobSource;
  country?: TargetCountry | undefined;
  onAdded?: () => void;
}) {
  const t = useTranslations("Jobs");
  const tProblem = useTranslations("Problem");
  const locale = useLocale();
  const add = useMutation(api.targets.add);
  const addLink = useAction(api.postingLink.add);
  const [kind, setKind] = useState<JobSource>(startWith);
  const [problem, setProblem] = useState<JobProblem>();
  const [paste, setPaste] = useState(false);
  const [pasteProblem, setPasteProblem] = useState<JobProblem>();
  // One id until the jobs are added, so a double click adds them once.
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const { busy, error, save } = useSave(
    () => {
      setRequestId(crypto.randomUUID());
      onAdded?.();
    },
    { reuse: true },
  );

  /** Has the page opened; when it can't be read, asks for the text instead. */
  async function readLink(args: Parameters<typeof addLink>[0]) {
    try {
      await addLink(args);
    } catch (cause) {
      const key = saveErrorKey(cause);
      if (key === "LINK_NOT_READABLE" || key === "LINK_NOT_ALLOWED") setPaste(true);
      throw cause;
    }
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const result = kind === "link" ? readJobLink(data) : readNewJobs(kind, data);
    const text = kind === "link" ? data.get("posting") : null;
    const pasted =
      typeof text === "string" && text.trim() !== "" ? readNewJobs("posting", data) : undefined;
    setProblem(result.ok ? undefined : result.problems[FIELD[kind]]);
    setPasteProblem(pasted?.ok === false ? pasted.problems.posting : undefined);
    const field = form.elements.namedItem(FIELD[kind]);
    const box = form.elements.namedItem("posting");
    if (!(field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement)) return;
    if (!result.ok) {
      field.focus();
      return;
    }
    if (pasted?.ok === false) {
      if (box instanceof HTMLTextAreaElement) box.focus();
      return;
    }
    await save(async () => {
      const common = { requestId, ...readSettings(data) };
      if (typeof result.value !== "string") await add({ ...common, inputs: result.value });
      else if (pasted === undefined) await readLink({ ...common, link: result.value });
      else await add({ ...common, inputs: pasted.value, link: result.value });
      // Country and language stay: the next job is often for the same place.
      field.value = "";
      setPaste(false);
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
                    setPaste(false);
                    setPasteProblem(undefined);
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
          <>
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
            {paste && (
              <TextArea
                key="paste"
                label={t("pasteLabel")}
                hint={t("pasteHint")}
                problem={pasteProblem && tProblem(pasteProblem)}
                name="posting"
                rows={8}
              />
            )}
          </>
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
          country={country ?? (locale === "mk" ? "MK" : "GB")}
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
