"use client";

import { api } from "@cv/backend/api";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useTranslations } from "next-intl";
import { Annotated } from "@/components/Annotated";
import { buttonClass } from "@/components/Button";
import { Message } from "@/components/Message";
import { Link } from "@/i18n/navigation";
import { AddJobsForm } from "./AddJobsForm";
import { JobItem } from "./JobItem";
import { MakeAllButton } from "./MakeAllButton";

export type CvState = FunctionReturnType<typeof api.cvs.states>[number];
export type Job = FunctionReturnType<typeof api.targets.list>[number];

export function JobsPage() {
  const t = useTranslations("Jobs");
  const tApp = useTranslations("App");
  const jobs = useQuery(api.targets.list, {});
  const states = useQuery(api.cvs.states, {});
  if (jobs === undefined || states === undefined) return <p role="status">{tApp("loading")}</p>;
  const cvs = new Map(states.map((cv) => [cv.targetId, cv]));
  return (
    <>
      <p className="max-w-prose text-lg">{t("intro")}</p>
      {jobs.length === 0 ? (
        <Annotated>
          <Message kind="note">
            <p>{t("empty")}</p>
            <Link href="/find" className={`${buttonClass()} mt-3`}>
              {tApp("find")}
            </Link>
          </Message>
        </Annotated>
      ) : (
        <>
          <MakeAllButton
            jobs={jobs.filter((job) => job.state.kind === "ready" && !cvs.has(job.id))}
          />
          <ul>
            {jobs.map((job) => (
              <JobItem key={job.id} job={job} cv={cvs.get(job.id)} />
            ))}
          </ul>
        </>
      )}
      <AddJobsForm />
    </>
  );
}
