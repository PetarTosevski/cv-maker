"use client";

import type { CvPlan } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/Button";
import type { Cv } from "./CvPage";
import { ExtrasChoice } from "./ExtrasChoice";
import { LayoutChoice } from "./LayoutChoice";
import { Panel } from "./Panel";
import { STYLE_LABEL, StyleChoice } from "./StyleChoice";

/** Beside the CV only what is set now, until the user wants to change it; in a tab, everything. */
export function SettingsPanel({ cv, plan }: { cv: Cv; plan: CvPlan }) {
  const t = useTranslations("Cv");
  const [open, setOpen] = useState(false);
  const { id, layout, style, extras, country, snapshot } = cv;
  return (
    <Panel title={t("settings")}>
      <dl className={`mt-2 max-wide:hidden ${open ? "hidden" : ""}`}>
        {[
          [t("layout"), t(layout)],
          [t("style"), t(STYLE_LABEL[style])],
        ].map(([name, value]) => (
          <div key={name} className="border-t border-rule py-2">
            <dt className="text-ink-quiet">{name}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <div
        id="settings"
        className={`mt-3 space-y-6 border border-rule-soft bg-paper p-4 ${open ? "" : "wide:hidden"}`}
      >
        <LayoutChoice cvId={id} layout={layout} />
        <StyleChoice cvId={id} style={style} plan={plan} snapshot={snapshot} />
        <ExtrasChoice cvId={id} country={country} extras={extras} snapshot={snapshot} />
      </div>
      <Button
        aria-expanded={open}
        aria-controls="settings"
        onClick={() => setOpen(!open)}
        className="mt-3 max-wide:hidden"
      >
        {t(open ? "settingsDone" : "settingsChange")}
      </Button>
    </Panel>
  );
}
