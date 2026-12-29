"use client";

import { api } from "@cv/backend/api";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Annotated, Note } from "@/components/Annotated";
import { Button } from "@/components/Button";
import { DeleteButton } from "@/components/DeleteButton";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Message } from "@/components/Message";
import { LINK, TextButton } from "@/components/TextButton";
import { useSave } from "@/lib/use-save";
import { JobCv } from "./JobCv";
import { JobEditForm } from "./JobEditForm";
import { JobStatus } from "./JobStatus";
import type { CvState, Job } from "./JobsPage";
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
  const assumed = brief?.requirements.some(({ basis }) => basis === "assumed") ?? false;
  const name = brief?.title ?? job.label;

  if (brief && editing) {
    return (
      <li>
        <Annotated>
          <div className="border-2 border-pencil bg-paper p-4 sm:p-6">
            <JobEditForm job={job} brief={brief} onClose={() => setEditing(false)} />
          </div>
        </Annotated>
      </li>
    );
  }
  return (
    <li>
      <Annotated note={brief && <Note>{t(assumed ? "assumedNote" : "listNote")}</Note>}>
        <div className="border border-rule-soft bg-paper p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-x-6">
            <div className="min-w-0 flex-1 basis-64 break-words">
              <h2 className="type-heading">{name}</h2>
              {brief?.employer !== undefined && <p>{brief.employer}</p>}
              <p className="text-ink-quiet">
                {t("applying", {
                  country: tCountry(job.country),
                  language: tLanguage(job.cvLanguage),
                })}
              </p>
              {job.link !== null && (
                <a href={job.link} target="_blank" rel="noopener noreferrer" className={LINK}>
                  {t("openAd")}
                </a>
              )}
            </div>
            <div className="flex flex-wrap gap-x-5">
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
            <div className="mt-3">
              <Message kind="working" role="status">
                {t("reading")}
              </Message>
            </div>
          )}
          {state.kind === "failed" && (
            <div className="mt-3">
              <Message kind="problem" role="alert">
                <p>{tError(ERRORS.find((code) => code === state.code) ?? "TARGET_FAILED")}</p>
                <Button
                  className="mt-3"
                  disabled={busy}
                  onClick={() => save(() => retry({ id: job.id }))}
                >
                  {t("retry")}
                </Button>
                <ErrorMessage text={error && tProblem(error)} />
              </Message>
            </div>
          )}
          {brief && <JobStatus job={job} name={name} />}
          {brief && <RequirementList requirements={brief.requirements} />}
          {brief && <JobCv targetId={job.id} name={name} cv={cv} />}
        </div>
      </Annotated>
    </li>
  );
}
