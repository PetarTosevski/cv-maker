"use client";

import { api } from "@cv/backend/api";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { wordedParts } from "@/lib/cv/worded-parts";
import { CheckList } from "./CheckList";
import { CoverageLists } from "./CoverageLists";
import { CvPreview } from "./CvPreview";
import { DecisionList } from "./DecisionList";
import { DownloadBar } from "./DownloadBar";
import { ExtrasChoice } from "./ExtrasChoice";
import { LayoutChoice } from "./LayoutChoice";
import { MakeButton } from "./MakeButton";
import { StyleChoice } from "./StyleChoice";
import { WordingList } from "./WordingList";

type Cv = NonNullable<FunctionReturnType<typeof api.cvs.get>>;

/** The CV for one job: the CV itself, then what needs a look, then the reasons. */
export function CvPage({ targetId }: { targetId: string }) {
  const t = useTranslations("Cv");
  const tApp = useTranslations("App");
  const jobs = useQuery(api.targets.list, {});
  const cv = useQuery(api.cvs.get, { targetId });
  if (jobs === undefined || cv === undefined) return <p role="status">{tApp("loading")}</p>;
  const job = jobs.find(({ id }) => id === targetId);

  return (
    <>
      <Link
        href="/jobs"
        className="inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline"
      >
        {t("back")}
      </Link>
      {job === undefined ? (
        <p className="mt-4">{t("missing")}</p>
      ) : (
        <>
          <h1 className="text-3xl font-semibold text-balance">
            {t("title", { job: job.state.kind === "ready" ? job.state.brief.title : job.label })}
          </h1>
          {cv === null ? (
            <>
              <p className="mt-4">{t("none")}</p>
              <p className="mt-2 max-w-prose text-sm text-muted">{t("privacy")}</p>
              <MakeButton targetId={job.id} label={t("make")} />
            </>
          ) : (
            <CvBody cv={cv} job={job.id} />
          )}
        </>
      )}
    </>
  );
}

function CvBody({ cv, job }: { cv: Cv; job: Parameters<typeof MakeButton>[0]["targetId"] }) {
  const t = useTranslations("Cv");
  const tError = useTranslations("CvError");
  const { state } = cv;
  if (state.kind === "working") {
    return (
      <p role="status" className="mt-4">
        {t("working")}
      </p>
    );
  }
  if (state.kind === "failed" || cv.cv === null) {
    const outage = state.kind === "failed" && state.code === "AI_NOT_AVAILABLE";
    return (
      <>
        <p role="alert" className="mt-4 max-w-prose text-danger">
          {tError(outage ? "AI_NOT_AVAILABLE" : "TAILOR_FAILED")}
        </p>
        <MakeButton targetId={job} label={t("retry")} />
      </>
    );
  }
  const { document, plan, wording } = cv.cv;
  const parts = wordedParts(wording, cv.snapshot, document);
  const doubts = parts.filter(({ worded }) => worded.status === "check");
  return (
    <>
      {cv.outdated && (
        <div className="mt-4 rounded border border-line bg-white p-4">
          <p>{t("outdated")}</p>
          <MakeButton targetId={job} label={t("again")} />
        </div>
      )}
      <CheckList cvId={cv.id} parts={doubts} />
      <LayoutChoice cvId={cv.id} layout={cv.layout} />
      <StyleChoice cvId={cv.id} style={cv.style} plan={plan} snapshot={cv.snapshot} />
      <ExtrasChoice cvId={cv.id} country={cv.country} extras={cv.extras} snapshot={cv.snapshot} />
      <CvPreview document={document} />
      <DownloadBar
        document={document}
        job={cv.brief.title}
        language={cv.cvLanguage}
        maxPages={plan.maxPages}
        unsettled={doubts.length}
      />
      <CoverageLists brief={cv.brief} unmetIds={plan.unmetIds} partlyIds={plan.partlyIds} />
      <DecisionList cvId={cv.id} snapshot={cv.snapshot} brief={cv.brief} plan={plan} />
      <WordingList cvId={cv.id} parts={parts} />
    </>
  );
}
