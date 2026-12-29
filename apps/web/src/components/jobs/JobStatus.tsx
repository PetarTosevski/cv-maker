"use client";

import { api } from "@cv/backend/api";
import { ApplicationStatus } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useFormatter, useTranslations } from "next-intl";
import { useId } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { useSave } from "@/lib/use-save";
import type { Job } from "./JobsPage";

/** Where the application stands. Choosing saves it, dated today. */
export function JobStatus({ job, name }: { job: Job; name: string }) {
  const t = useTranslations("Jobs");
  const tStatus = useTranslations("Status");
  const tProblem = useTranslations("Problem");
  const format = useFormatter();
  const setStatus = useMutation(api.targets.setStatus);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  const id = useId();
  const { application } = job;
  const day = (date: string) =>
    format.dateTime(new Date(`${date}T12:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <label htmlFor={id} className="font-semibold">
          {t("status")}
          <span className="sr-only">: {name}</span>
        </label>
        <select
          id={id}
          value={application?.status ?? "saved"}
          disabled={busy}
          onChange={(event) => {
            const status = ApplicationStatus.parse(event.target.value);
            void save(() => setStatus({ id: job.id, status }));
          }}
          className="min-h-11 rounded border border-field bg-paper px-3"
        >
          {ApplicationStatus.options.map((status) => (
            <option key={status} value={status}>
              {tStatus(status)}
            </option>
          ))}
        </select>
        {application && (
          <p className="text-ink-quiet">
            {application.appliedOn !== undefined && application.status !== "applied"
              ? t("statusSinceApplied", {
                  since: day(application.since),
                  applied: day(application.appliedOn),
                })
              : t("statusSince", { since: day(application.since) })}
          </p>
        )}
      </div>
      <ErrorMessage text={error && tProblem(error)} />
    </div>
  );
}
