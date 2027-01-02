"use client";

import { api } from "@cv/backend/api";
import type { FoundJob, JobSearchSource, TargetCountry, TargetInput } from "@cv/protocol";
import { useAction, useMutation } from "convex/react";
import { useLocale, useTranslations } from "next-intl";
import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { TextArea } from "@/components/TextField";
import { SettingsFields } from "@/components/jobs/SettingsFields";
import { readNewJobs, readSettings, type JobProblem } from "@/lib/jobs/read-form";
import { saveErrorKey } from "@/lib/save-error";
import { useSave } from "@/lib/use-save";

/** Services whose links lead straight to the ad. The others lead through a page of their own. */
const READABLE: readonly JobSearchSource[] = ["kariera", "theirstack"];

/**
 * Adds a found job with its ad, read from the link where that works. Otherwise
 * the user copies the text.
 */
export function AddFoundJob({
  job,
  country,
  onAdded,
  onCancel,
}: {
  job: FoundJob;
  country: TargetCountry;
  onAdded: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("Find");
  const tProfile = useTranslations("Profile");
  const tProblem = useTranslations("Problem");
  const locale = useLocale();
  const add = useMutation(api.targets.add);
  const { busy, error, save } = useSave(onAdded);
  const addLink = useAction(api.postingLink.add);
  const [paste, setPaste] = useState(!READABLE.includes(job.source));
  const [problem, setProblem] = useState<JobProblem>();
  const [requestId] = useState(() => crypto.randomUUID());

  const send = (form: HTMLFormElement, inputs: TargetInput[]) =>
    save(() => add({ requestId, ...readSettings(new FormData(form)), inputs, link: job.link }));

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!paste) {
      void save(async () => {
        try {
          await addLink({ requestId, ...readSettings(new FormData(form)), link: job.link });
        } catch (cause) {
          const key = saveErrorKey(cause);
          if (key === "LINK_NOT_READABLE" || key === "LINK_NOT_ALLOWED") setPaste(true);
          throw cause;
        }
      });
      return;
    }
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
      {paste && (
        <TextArea
          label={t("pasteLabel")}
          hint={t("pasteHint")}
          problem={problem && tProblem(problem)}
          name="posting"
          rows={6}
          autoFocus
        />
      )}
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
