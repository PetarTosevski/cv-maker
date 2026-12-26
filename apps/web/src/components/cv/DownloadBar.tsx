"use client";

import type { CvDocument } from "@cv/core";
import type { CvLanguage } from "@cv/protocol";
import { api } from "@cv/backend/api";
import { useQuery } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { createCvFile, type FileKind } from "@/lib/cv/download";
import { saveFile } from "@/lib/save-file";

/** Creates the files in the browser: the CV is not sent anywhere. */
export function DownloadBar({
  document,
  job,
  language,
  maxPages,
  unsettled,
}: {
  document: CvDocument;
  job: string;
  language: CvLanguage;
  /** Null when this kind of CV may be as long as it needs. */
  maxPages: number | null;
  /** How many texts may still claim too much. Until there are none, nothing can be sent. */
  unsettled: number;
}) {
  const t = useTranslations("Cv");
  const photo = useQuery(api.photo.get, document.photo ? {} : "skip") ?? null;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pages, setPages] = useState<number | null>(null);

  async function download(kind: FileKind) {
    setBusy(true);
    setFailed(false);
    try {
      const file = await createCvFile(kind, document, { job, language, photo });
      saveFile(file);
      if (file.pages !== null) setPages(file.pages);
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
    setBusy(false);
  }

  if (unsettled > 0) return <p className="mt-6">{t("settleFirst", { count: unsettled })}</p>;
  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-4">
        <button
          type="button"
          disabled={busy}
          onClick={() => void download("pdf")}
          className="min-h-11 rounded bg-accent px-5 font-medium text-white disabled:opacity-70"
        >
          {t("pdf")}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void download("docx")}
          className="min-h-11 rounded border border-accent px-5 font-medium text-accent disabled:opacity-70"
        >
          {t("docx")}
        </button>
      </div>
      <p role="status" className="mt-2 max-w-prose text-sm text-muted">
        {busy ? t("creating") : t("downloadHint")}
      </p>
      {pages !== null && maxPages !== null && pages > maxPages && (
        <p role="alert" className="mt-2 max-w-prose">
          {t("tooLong", { pages, max: maxPages })}
        </p>
      )}
      <ErrorMessage text={failed ? t("downloadFailed") : null} />
    </div>
  );
}
