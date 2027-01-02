"use client";

import type { Id } from "@cv/backend/data-model";
import { useTranslations } from "next-intl";
import { buttonClass } from "@/components/Button";
import { Icon } from "@/components/Icon";
import { Link } from "@/i18n/navigation";
import type { CvState } from "./JobsPage";

/** The way from a job to its CV. */
export function JobCv({
  targetId,
  name,
  cv,
}: {
  targetId: Id<"targets">;
  name: string;
  cv: CvState | undefined;
}) {
  const t = useTranslations("Cv");
  const tJobs = useTranslations("Jobs");
  const tFit = useTranslations("Fit");
  const exists = cv !== undefined;
  const state = cv?.state.kind;
  return (
    <div className="mt-5 flex flex-wrap gap-y-2 border-t border-rule-soft pt-4 items-center gap-x-4">
      <Link
        href={`/jobs/${targetId}`}
        aria-label={t(exists ? "openNamed" : "makeNamed", { name })}
        className={buttonClass("primary")}
      >
        {t(exists ? "open" : "make")}
      </Link>
      {state === "ready" && (
        <span className="inline-flex items-center gap-2 font-semibold text-done">
          <Icon name="full" />
          {tJobs("cvMade")}
        </span>
      )}
      {state === "ready" && cv?.fit && (
        <span>
          {tFit(cv.fit.level)}
          {cv.fit.must.total > 0 && ` · ${tFit("must", cv.fit.must)}`}
        </span>
      )}
      {state === "ready" && cv !== undefined && cv.unsettled > 0 && (
        <span className="inline-flex items-center gap-2 font-semibold text-check">
          <Icon name="question" />
          {tJobs("toCheck", { count: cv.unsettled })}
        </span>
      )}
      {cv === undefined && <span className="text-ink-quiet">{tJobs("noCv")}</span>}
      {state === "working" && (
        <span role="status" className="text-ink-quiet">
          {t("workingShort")}
        </span>
      )}
    </div>
  );
}
