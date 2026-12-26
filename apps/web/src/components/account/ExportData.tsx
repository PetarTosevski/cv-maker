"use client";

import { useConvex } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { exportData } from "@/lib/account/export-data";
import { saveFile } from "@/lib/save-file";

export function ExportData() {
  const t = useTranslations("Account");
  const convex = useConvex();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function download() {
    setBusy(true);
    setFailed(false);
    try {
      saveFile({ blob: await exportData(convex), name: "cv-maker-data.json" });
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
    setBusy(false);
  }

  return (
    <section aria-labelledby="export" className="mt-8 max-w-prose">
      <h2 id="export" className="text-xl font-semibold">
        {t("exportTitle")}
      </h2>
      <p className="mt-2">{t("exportIntro")}</p>
      <button
        type="button"
        disabled={busy}
        onClick={() => void download()}
        className="mt-3 min-h-11 rounded border border-accent px-5 font-medium text-accent disabled:opacity-70"
      >
        {busy ? t("exporting") : t("export")}
      </button>
      <ErrorMessage text={failed ? t("exportFailed") : null} />
    </section>
  );
}
