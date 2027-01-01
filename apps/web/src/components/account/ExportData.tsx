"use client";

import { useConvex } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Sheet } from "@/components/Sheet";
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
      saveFile({ blob: await exportData(convex), name: "six-seconds-data.json" });
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
    setBusy(false);
  }

  return (
    <Sheet id="export" title={t("exportTitle")}>
      <p className="mt-2">{t("exportIntro")}</p>
      <Button disabled={busy} onClick={() => void download()} className="mt-4">
        {busy ? t("exporting") : t("export")}
      </Button>
      <ErrorMessage text={failed ? t("exportFailed") : null} />
    </Sheet>
  );
}
