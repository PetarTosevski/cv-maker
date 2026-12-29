"use client";

import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import { hasSetting, headingOf } from "@cv/core";
import {
  Decision,
  type CvPlan,
  type Entry,
  type PlanItem,
  type ProfileSnapshot,
  type TargetBrief,
} from "@cv/protocol";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { ErrorMessage } from "@/components/ErrorMessage";
import { TextButton } from "@/components/TextButton";
import type { Selection } from "@/lib/cv/selection";
import type { WordedPart } from "@cv/core";
import { ENTRY_KINDS } from "@/lib/profile/entry-fields";
import { useSave } from "@/lib/use-save";
import { AddContext } from "./AddContext";
import { Panel } from "./Panel";
import { ReasonRow } from "./ReasonRow";
import { useReason } from "./use-reason";

const RESULT = {
  keep: { icon: "full", label: "isKeep" },
  shorten: { icon: "half", label: "isShorten" },
  drop: { icon: "none", label: "isDrop" },
} as const;

/** With more rows than this, each is folded to one line. */
const LONG = 10;

/** Everything in the profile, what happened to it in this CV, why, and how it is worded. */
export function ReasonsPanel({
  cvId,
  snapshot,
  brief,
  plan,
  parts,
  selected,
}: {
  cvId: Id<"tailoredCvs">;
  snapshot: ProfileSnapshot;
  brief: TargetBrief;
  plan: CvPlan;
  parts: WordedPart[];
  selected: Selection | null;
}) {
  const t = useTranslations("Cv");
  const tKind = useTranslations("EntryKind");
  const tProfile = useTranslations("Profile");
  const entries = new Map(snapshot.entries.map(({ id, entry }) => [id, entry]));
  const reason = useReason(entries, brief);
  // What the user says about themselves is never printed, so there is nothing to decide about it.
  const decided = plan.items.filter(
    ({ entryId }) => entries.get(entryId)?.details.kind !== "about",
  );
  const count = (decision: Decision) => decided.filter((item) => item.decision === decision).length;
  const folds = decided.length > LONG;
  // Picking something opens its row anew.
  const keyOf = (row: string) => (selected?.row === row ? `${row} ${selected.part ?? ""}` : row);
  const top = [
    { row: "contact", name: tProfile("contact") },
    { row: "summary", name: t("summary") },
  ].map((item) => ({ ...item, parts: partsOf(parts, item.row, undefined) }));

  return (
    <Panel
      title={t("whyTitle")}
      intro={t("whyCount", {
        keep: count("keep"),
        shorten: count("shorten"),
        drop: count("drop"),
      })}
    >
      <div className="mt-4">
        <h3 className="font-semibold text-ink-quiet">{t("topTitle")}</h3>
        <ul>
          {top.map(
            (item) =>
              item.parts.length > 0 && (
                <ReasonRow
                  key={keyOf(item.row)}
                  cvId={cvId}
                  row={item.row}
                  name={item.name}
                  folds
                  parts={item.parts}
                  selected={selected}
                />
              ),
          )}
        </ul>
      </div>
      {ENTRY_KINDS.map((kind) => {
        const items = decided.filter(({ entryId }) => entries.get(entryId)?.details.kind === kind);
        if (items.length === 0) return null;
        return (
          <div key={kind} className="mt-4">
            <h3 className="font-semibold text-ink-quiet">{tKind(kind)}</h3>
            <ul>
              {items.map((item) => {
                const entry = entries.get(item.entryId);
                if (entry === undefined) return null;
                return (
                  <DecidedRow
                    key={keyOf(item.entryId)}
                    cvId={cvId}
                    item={item}
                    entry={entry}
                    reason={reason(item)}
                    folds={folds}
                    parts={partsOf(parts, item.entryId, entry)}
                    selected={selected}
                  />
                );
              })}
            </ul>
          </div>
        );
      })}
    </Panel>
  );
}

function DecidedRow({
  cvId,
  item,
  entry,
  reason,
  folds,
  parts,
  selected,
}: {
  cvId: Id<"tailoredCvs">;
  item: PlanItem;
  entry: Entry;
  reason: string;
  folds: boolean;
  parts: WordedPart[];
  selected: Selection | null;
}) {
  const t = useTranslations("Cv");
  const tProblem = useTranslations("Problem");
  const decide = useMutation(api.cvs.decide);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  const { title, place } = headingOf(entry);
  const choose = (decision: Decision | null) =>
    void save(() => decide({ id: cvId, entryId: item.entryId, decision }));
  const { icon, label } = RESULT[item.decision];

  return (
    <ReasonRow
      cvId={cvId}
      row={item.entryId}
      name={title}
      result={{ icon, label: t(label) }}
      folds={folds}
      parts={parts}
      extra={
        item.decision === "keep" &&
        hasSetting(entry) &&
        !parts.some(({ part }) => part.kind === "heading" && part.field === "context") && (
          <AddContext cvId={cvId} row={item.entryId} name={title} entry={entry} />
        )
      }
      selected={selected}
      control={
        <select
          aria-label={t("choice", { name: [title, place].filter(Boolean).join(", ") })}
          disabled={busy}
          value={item.decision}
          onChange={(event) => choose(Decision.parse(event.target.value))}
          className="min-h-11 rounded border border-field bg-paper px-2"
        >
          {Decision.options.map((decision) => (
            <option key={decision} value={decision}>
              {t(RESULT[decision].label)}
            </option>
          ))}
        </select>
      }
    >
      <p className="type-note mt-1">{reason}</p>
      {item.reason.kind === "USER" && (
        <TextButton disabled={busy} onClick={() => choose(null)}>
          {t("auto")}
        </TextButton>
      )}
      {entry.statements.length > 0 && item.decision !== "drop" && (
        <p className="text-sm text-ink-quiet">
          {t("shown", { shown: item.statementIds.length, total: entry.statements.length })}
        </p>
      )}
      <ErrorMessage text={error && tProblem(error)} />
    </ReasonRow>
  );
}

/** The texts that belong to one row. */
function partsOf(parts: WordedPart[], row: string, entry: Entry | undefined): WordedPart[] {
  const statements = new Set(entry?.statements.map(({ id }) => id));
  return parts.filter(({ part }) => {
    if (part.kind === "summary") return row === "summary";
    return part.kind === "heading" ? part.id === row : statements.has(part.id);
  });
}
