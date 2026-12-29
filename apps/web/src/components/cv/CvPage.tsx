"use client";

import { api } from "@cv/backend/api";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { Message } from "@/components/Message";
import { LINK } from "@/components/TextButton";
import type { Job } from "@/components/jobs/JobsPage";
import { Link } from "@/i18n/navigation";
import { wordedParts } from "@cv/core";
import { CvWorkspace } from "./CvWorkspace";
import { DownloadBar } from "./DownloadBar";
import { LetterSection } from "./LetterSection";
import { MakeButton } from "./MakeButton";

export type Cv = NonNullable<FunctionReturnType<typeof api.cvs.get>>;

/** The CV for one job, or how far it is. */
export function CvPage({ targetId }: { targetId: string }) {
  const t = useTranslations("Cv");
  const tApp = useTranslations("App");
  const jobs = useQuery(api.targets.list, {});
  const cv = useQuery(api.cvs.get, { targetId });
  if (jobs === undefined || cv === undefined) return <p role="status">{tApp("loading")}</p>;
  const job = jobs.find(({ id }) => id === targetId);

  return (
    <div className="mx-auto max-w-[87rem]">
      <Link href="/jobs" className={LINK}>
        <Icon name="left" className="mr-1 size-4" />
        {t("back")}
      </Link>
      {job === undefined ? <p className="mt-4">{t("missing")}</p> : <CvOfJob job={job} cv={cv} />}
    </div>
  );
}

function CvOfJob({ job, cv }: { job: Job; cv: Cv | null }) {
  const t = useTranslations("Cv");
  const tError = useTranslations("CvError");
  if (cv === null) {
    return (
      <>
        <Title job={job} />
        <Waiting>
          <Message kind="note">
            <p>{t("none")}</p>
            <p className="mt-2 text-sm text-ink-quiet">{t("privacy")}</p>
            <MakeButton targetId={job.id} label={t("make")} />
          </Message>
        </Waiting>
      </>
    );
  }
  const { state, cv: content } = cv;
  if (state.kind === "working") {
    return (
      <>
        <Title job={job} />
        <Waiting>
          <Message kind="working" role="status">
            {t("working")}
          </Message>
        </Waiting>
      </>
    );
  }
  if (state.kind === "failed" || content === null) {
    const outage = state.kind === "failed" && state.code === "AI_NOT_AVAILABLE";
    return (
      <>
        <Title job={job} />
        <Waiting>
          <Message kind="problem" role="alert">
            <p>{tError(outage ? "AI_NOT_AVAILABLE" : "TAILOR_FAILED")}</p>
            <MakeButton targetId={job.id} label={t("retry")} />
          </Message>
        </Waiting>
      </>
    );
  }
  const parts = wordedParts(content.wording, cv.snapshot, content.document);
  return (
    <>
      <Title job={job}>
        <DownloadBar
          document={content.document}
          job={cv.brief.title}
          language={cv.cvLanguage}
          maxPages={content.plan.maxPages}
          unsettled={parts.filter(({ worded }) => worded.status === "check").length}
        />
      </Title>
      {cv.outdated && (
        <div className="mt-4">
          <Message kind="check">
            <p>{t("outdated")}</p>
            <MakeButton targetId={job.id} label={t("again")} />
          </Message>
        </div>
      )}
      <CvWorkspace cv={cv} content={content} parts={parts} />
      <LetterSection cvId={cv.id} sender={content.document} />
    </>
  );
}

function Title({ job, children }: { job: Job; children?: ReactNode }) {
  const t = useTranslations("Cv");
  const tJobs = useTranslations("Jobs");
  const tCountry = useTranslations("Country");
  const tLanguage = useTranslations("Language");
  const brief = job.state.kind === "ready" ? job.state.brief : null;
  const applying = tJobs("applying", {
    country: tCountry(job.country),
    language: tLanguage(job.cvLanguage),
  });
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <div>
        <h1 className="type-title">{t("title", { job: brief?.title ?? job.label })}</h1>
        <p className="text-lg text-ink-quiet">
          {[brief?.employer, applying].filter(Boolean).join(" · ")}
        </p>
      </div>
      {children}
    </div>
  );
}

/** What is going on, beside the empty sheet the CV will appear on. */
function Waiting({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-[22.75rem_minmax(0,37.5rem)]">
      <div>{children}</div>
      <div
        aria-hidden="true"
        className="space-y-5 bg-paper p-12 shadow-sheet max-lg:hidden lg:min-h-[53rem]"
      >
        {["w-2/5 h-7", "w-3/5 h-3", "w-full h-3", "w-4/5 h-3", "w-1/4 h-4", "w-full h-3"].map(
          (size, index) => (
            <div key={index} className={`bg-desk ${size}`} />
          ),
        )}
      </div>
    </div>
  );
}
