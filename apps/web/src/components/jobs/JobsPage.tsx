"use client";

import { api } from "@cv/backend/api";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useTranslations } from "next-intl";
import { AddJobsForm } from "./AddJobsForm";
import { JobItem } from "./JobItem";

export type Job = FunctionReturnType<typeof api.targets.list>[number];

export function JobsPage() {
  const t = useTranslations("Jobs");
  const tApp = useTranslations("App");
  const jobs = useQuery(api.targets.list, {});
  if (jobs === undefined) return <p role="status">{tApp("loading")}</p>;
  return (
    <>
      <p className="max-w-prose">{t("intro")}</p>
      <AddJobsForm />
      {jobs.length === 0 ? (
        <p className="mt-10 border-t border-line pt-5 text-muted">{t("empty")}</p>
      ) : (
        <ul className="mt-10">
          {jobs.map((job) => (
            <JobItem key={job.id} job={job} />
          ))}
        </ul>
      )}
    </>
  );
}
