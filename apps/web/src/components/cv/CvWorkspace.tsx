"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/Button";
import type { Selection, Tab } from "@/lib/cv/selection";
import type { WordedPart } from "@cv/core";
import { CheckPanel } from "./CheckPanel";
import { Connectors } from "./Connectors";
import type { Cv } from "./CvPage";
import { CvPreview } from "./CvPreview";
import { CvTabs } from "./CvTabs";
import { JobPanel } from "./JobPanel";
import { ReasonsPanel } from "./ReasonsPanel";
import { SettingsPanel } from "./SettingsPanel";

/**
 * The CV with everything about it: three columns on a wide screen, the CV and
 * one tab on a laptop, and the CV above one tab on a phone.
 */
export function CvWorkspace({
  cv,
  content: { document, plan },
  parts,
}: {
  cv: Cv;
  content: NonNullable<Cv["cv"]>;
  parts: WordedPart[];
}) {
  const t = useTranslations("Cv");
  const doubts = parts.filter(({ worded }) => worded.status === "check");
  const [tab, setTab] = useState<Tab>(doubts.length > 0 ? "check" : "reasons");
  const [selected, setSelected] = useState<Selection | null>(null);
  const [asked, setAsked] = useState(0);
  const [large, setLarge] = useState(false);
  const board = useRef<HTMLDivElement>(null);
  // Settling one brings up the next.
  const index = Math.min(asked, Math.max(doubts.length - 1, 0));
  const current = doubts[index]?.key;

  useEffect(() => {
    if (selected === null) return;
    const row = board.current?.querySelector(`[data-row="${CSS.escape(selected.row)}"]`);
    row?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  function select(next: Selection) {
    const doubt = doubts.findIndex(({ key }) => key === next.part);
    if (doubt !== -1) {
      setAsked(doubt);
      setTab("check");
      return;
    }
    setSelected(next);
    setTab("reasons");
  }

  /** Beside each other on a wide screen, otherwise only the chosen one. */
  const shownIn = (name: Tab) => (tab === name ? "" : "max-wide:hidden");
  const watch = JSON.stringify([selected, current, parts, plan]);

  return (
    <div
      ref={board}
      className="relative mt-5 grid gap-x-8 gap-y-4 max-lg:pb-16 lg:grid-cols-[minmax(0,37.5rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] wide:grid-cols-[22.75rem_37.5rem_22.75rem] wide:grid-rows-1 wide:justify-center"
    >
      <div
        data-sheet=""
        className="relative min-w-0 self-start lg:sticky lg:top-4 lg:row-span-2 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto wide:static wide:col-start-2 wide:row-span-1 wide:row-start-1 wide:max-h-none wide:overflow-visible"
      >
        <div className={large ? "" : "max-sm:max-h-[45dvh] max-sm:overflow-y-auto"}>
          <CvPreview
            document={document}
            parts={parts}
            current={current}
            selected={selected}
            large={large}
            onSelect={select}
          />
        </div>
        <Button
          aria-pressed={large}
          onClick={() => setLarge(!large)}
          className="absolute right-3 bottom-3 sm:hidden"
        >
          {t(large ? "smaller" : "enlarge")}
        </Button>
        <p className="mt-4 text-center text-ink-quiet max-sm:hidden">{t("selectHint")}</p>
      </div>
      <CvTabs tab={tab} doubts={doubts.length} onChoose={setTab} />
      <div
        className={`min-w-0 lg:col-start-2 wide:col-start-1 wide:row-start-1 ${shownIn("reasons")}`}
      >
        <ReasonsPanel
          cvId={cv.id}
          snapshot={cv.snapshot}
          brief={cv.brief}
          plan={plan}
          parts={parts}
          selected={selected}
        />
      </div>
      <div
        className={`min-w-0 space-y-8 lg:col-start-2 wide:col-start-3 wide:row-start-1 ${tab === "reasons" ? "max-wide:hidden" : ""}`}
      >
        <div className={shownIn("check")}>
          <CheckPanel cvId={cv.id} parts={doubts} index={index} onMove={setAsked} />
        </div>
        <div className={shownIn("job")}>
          <JobPanel brief={cv.brief} plan={plan} />
        </div>
        <div className={shownIn("settings")}>
          <SettingsPanel cv={cv} plan={plan} />
        </div>
      </div>
      <Connectors watch={watch} />
    </div>
  );
}
