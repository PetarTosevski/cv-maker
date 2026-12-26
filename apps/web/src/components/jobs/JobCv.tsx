"use client";

import type { Id } from "@cv/backend/data-model";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export type CvState = "working" | "failed" | "ready";

/** The way from a job to its CV. */
export function JobCv({
  targetId,
  name,
  state,
}: {
  targetId: Id<"targets">;
  name: string;
  state: CvState | undefined;
}) {
  const t = useTranslations("Cv");
  const exists = state !== undefined;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4">
      <Link
        href={`/jobs/${targetId}`}
        aria-label={t(exists ? "openNamed" : "makeNamed", { name })}
        className="inline-flex min-h-11 items-center rounded border border-accent px-4 font-medium text-accent"
      >
        {t(exists ? "open" : "make")}
      </Link>
      {state === "working" && (
        <span role="status" className="text-muted">
          {t("workingShort")}
        </span>
      )}
    </div>
  );
}
