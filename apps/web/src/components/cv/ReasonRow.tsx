"use client";

import type { Id } from "@cv/backend/data-model";
import { useTranslations } from "next-intl";
import { Fragment, useId, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { TextButton } from "@/components/TextButton";
import type { Selection } from "@/lib/cv/selection";
import type { WordedPart } from "@cv/core";
import { WordedRow } from "./WordedRow";

/** One thing in the CV: what was decided, why, and its wording. */
export function ReasonRow({
  cvId,
  row,
  name,
  result,
  folds,
  control,
  parts,
  extra,
  selected,
  children,
}: {
  cvId: Id<"tailoredCvs">;
  row: string;
  name: string;
  result?: { icon: IconName; label: string };
  /** In a long list each row is one line until it is opened. */
  folds: boolean;
  control?: ReactNode;
  parts: WordedPart[];
  /** Shown before the lines of an entry that could have a line about its setting and has none. */
  extra?: ReactNode;
  selected: Selection | null;
  children?: ReactNode;
}) {
  const t = useTranslations("Cv");
  const id = useId();
  const picked = selected?.row === row;
  const [unfolded, setUnfolded] = useState(picked);
  const [wording, setWording] = useState(picked);
  const action = t(wording ? "wordingHide" : "wordingShow");
  const showsAll = !folds || unfolded;
  // After the name of the entry, before what was done there: where the CV prints it.
  const lines = parts.findIndex(({ part }) => part.kind === "statement");
  const firstLine = lines === -1 ? parts.length : lines;
  const icon = result && <Icon name={result.icon} className="text-pencil" />;

  return (
    <li
      data-row={row}
      className={
        picked
          ? "-mx-3 scroll-my-4 border-2 border-pencil bg-paper px-2.5 py-2"
          : "border-t border-rule py-2"
      }
    >
      {folds && (
        <button
          type="button"
          aria-expanded={unfolded}
          onClick={() => setUnfolded(!unfolded)}
          className="flex min-h-9 w-full items-center gap-2 text-left"
        >
          {icon}
          <span className="min-w-0 flex-1 font-semibold break-words">{name}</span>
          <span className="text-ink-quiet">{result?.label}</span>
          <Icon name={unfolded ? "up" : "down"} className="size-4 text-pencil" />
        </button>
      )}
      {showsAll && (
        <>
          <div className="flex items-center gap-2">
            {!folds && <h4 className="min-w-0 flex-1 font-semibold break-words">{name}</h4>}
            {!folds && icon}
            {control}
          </div>
          {children}
          {parts.length > 0 && (
            <TextButton
              aria-expanded={wording}
              aria-controls={id}
              aria-label={t("wordingNamed", { action, name })}
              onClick={() => setWording(!wording)}
            >
              {action}
            </TextButton>
          )}
          <ul id={id} hidden={!wording} className="divide-y divide-rule-soft">
            {wording &&
              parts.map((part, index) => (
                <Fragment key={part.key}>
                  {index === firstLine && extra}
                  <WordedRow
                    cvId={cvId}
                    row={row}
                    part={part}
                    open={picked && selected.part === part.key}
                  />
                </Fragment>
              ))}
            {wording && firstLine === parts.length && extra}
          </ul>
        </>
      )}
    </li>
  );
}
