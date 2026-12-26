"use client";

import { api } from "@cv/backend/api";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { DeleteButton } from "@/components/DeleteButton";
import { ErrorMessage } from "@/components/ErrorMessage";
import { TextButton } from "@/components/TextButton";
import { useSave } from "@/lib/use-save";
import { JobCv, type CvState } from "./JobCv";
import { JobEditForm } from "./JobEditForm";
import type { Job } from "./JobsPage";
import { RequirementList } from "./RequirementList";

const ERRORS = ["NOT_A_JOB", "AI_NOT_AVAILABLE", "TARGET_FAILED"] as const;

/** One job: being read, failed, or with what it asks for. */
export function JobItem({ job, cv }: { job: Job; cv: CvState | undefined }) {
  const t = useTranslations("Jobs");
  const tError = useTranslations("JobError");
  const tProblem = useTranslations("Problem");
  const tProfile = useTranslations("Profile");
  const tCountry = useTranslations("Country");
  const tLanguage = useTranslations("Language");
  const remove = useMutation(api.targets.remove);
  const retry = useMutation(api.targets.retry);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  const [editing, setEditing] = useState(false);
  const { state } = job;
  const brief = state.kind === "ready" ? state.brief : null;
  const name = brief?.title ?? job.label;

  if (brief && editing) {
    return (
      <li className="border-t border-line py-5">
        <JobEditForm job={job} brief={brief} onClose={() => setEditing(false)} />
      </li>
    );
  }
  return (
    <li className="border-t border-line py-5">
      <div className="flex flex-wrap items-start justify-between gap-x-6">
        <div className="min-w-0 flex-1 basis-64 break-words">
          <h2 className="text-xl font-semibold">{name}</h2>
          {brief?.employer !== undefined && <p>{brief.employer}</p>}
          <p className="text-muted">
            {t("applying", {
              country: tCountry(job.country),
              language: tLanguage(job.cvLanguage),
            })}
          </p>
          {job.link !== null && (
            <a
              href={job.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center text-accent underline underline-offset-4"
            >
              {t("openAd")}
            </a>
          )}
        </div>
        <div className="flex gap-5">
          {brief && (
            <TextButton
              aria-label={tProfile("editNamed", { name })}
              onClick={() => setEditing(true)}
            >
              {tProfile("edit")}
            </TextButton>
          )}
          <DeleteButton name={name} onDelete={() => remove({ id: job.id })} />
        </div>
      </div>
      {state.kind === "reading" && (
        <p role="status" className="mt-3">
          {t("reading")}
        </p>
      )}
      {state.kind === "failed" && (
        <>
          <p role="alert" className="mt-3 max-w-prose text-danger">
            {tError(ERRORS.find((code) => code === state.code) ?? "TARGET_FAILED")}
          </p>
          <TextButton disabled={busy} onClick={() => save(() => retry({ id: job.id }))}>
            {t("retry")}
          </TextButton>
          <ErrorMessage text={error && tProblem(error)} />
        </>
      )}
      {brief && <RequirementList requirements={brief.requirements} />}
      {brief && <JobCv targetId={job.id} name={name} state={cv} />}
    </li>
  );
}
