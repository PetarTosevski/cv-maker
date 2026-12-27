"use client";

import type { CvDocument } from "@cv/core";
import type { CvLanguage } from "@cv/protocol";
import { api } from "@cv/backend/api";
import { useQuery } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Icon } from "@/components/Icon";
import { Message } from "@/components/Message";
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

  const locked = unsettled > 0;
  return (
    <div className="lg:text-right">
      <div className="flex flex-wrap items-center gap-3 lg:justify-end">
        <p
          className={`flex items-center gap-2 font-semibold ${locked ? "text-check" : "text-done"}`}
        >
          <Icon name={locked ? "question" : "full"} />
          {locked ? t("settleFirst", { count: unsettled }) : t("ready")}
        </p>
        {(["pdf", "docx"] as const).map((kind) => (
          <Button
            key={kind}
            look={kind === "pdf" ? "primary" : "secondary"}
            disabled={busy || locked}
            onClick={() => void download(kind)}
            className={locked ? "border-dashed" : ""}
          >
            {locked && <Icon name="lock" />}
            {t(kind)}
          </Button>
        ))}
      </div>
      {!locked && (
        <p role="status" className="mt-1 text-sm text-ink-quiet">
          {busy ? t("creating") : t("downloadHint")}
        </p>
      )}
      {pages !== null && maxPages !== null && pages > maxPages && (
        <div className="mt-2 text-left">
          <Message kind="check" role="alert">
            {t("tooLong", { pages, max: maxPages })}
          </Message>
        </div>
      )}
      <ErrorMessage text={failed ? t("downloadFailed") : null} />
    </div>
  );
}
