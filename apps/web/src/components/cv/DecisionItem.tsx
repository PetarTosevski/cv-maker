"use client";

import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import { headingOf } from "@cv/core";
import { Decision, type Entry, type PlanItem, type TargetBrief } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useFormatter, useTranslations } from "next-intl";
import { ErrorMessage } from "@/components/ErrorMessage";
import { useSave } from "@/lib/use-save";

const RESULT = { keep: "isKeep", shorten: "isShorten", drop: "isDrop" } as const;

export function DecisionItem({
  cvId,
  item,
  entries,
  brief,
}: {
  cvId: Id<"tailoredCvs">;
  item: PlanItem;
  entries: Map<string, Entry>;
  brief: TargetBrief;
}) {
  const t = useTranslations("Cv");
  const tProblem = useTranslations("Problem");
  const reason = useReason(entries, brief);
  const decide = useMutation(api.cvs.decide);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  const entry = entries.get(item.entryId);
  if (entry === undefined) return null;
  const { title, place } = headingOf(entry);
  const name = [title, place].filter(Boolean).join(", ");

  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 border-b border-line py-3">
      <div className="min-w-0 max-w-prose flex-1 basis-72 break-words">
        <h4 className="font-medium">{name}</h4>
        <p>
          <strong className="font-medium">{t(RESULT[item.decision])}.</strong> {reason(item)}
        </p>
        {entry.statements.length > 0 && item.decision !== "drop" && (
          <p className="text-sm text-muted">
            {t("shown", { shown: item.statementIds.length, total: entry.statements.length })}
          </p>
        )}
        <ErrorMessage text={error && tProblem(error)} />
      </div>
      <select
        aria-label={t("choice", { name })}
        disabled={busy}
        value={item.reason.kind === "USER" ? item.decision : ""}
        onChange={(event) => {
          const { value } = event.target;
          const decision = value === "" ? null : Decision.parse(value);
          void save(() => decide({ id: cvId, entryId: item.entryId, decision }));
        }}
        className="min-h-11 rounded border border-field bg-white px-3"
      >
        <option value="">{t("auto")}</option>
        {Decision.options.map((decision) => (
          <option key={decision} value={decision}>
            {t(decision)}
          </option>
        ))}
      </select>
    </li>
  );
}

/** Turns the reason of a decision into a sentence. */
function useReason(entries: Map<string, Entry>, brief: TargetBrief) {
  const t = useTranslations("Reason");
  const format = useFormatter();
  const requirements = (ids: string[]) =>
    format.list(brief.requirements.filter(({ id }) => ids.includes(id)).map(({ text }) => text));

  return ({ reason }: PlanItem): string => {
    switch (reason.kind) {
      case "PROVES":
      case "PROVES_OLD":
      case "PARTLY":
        return t(reason.kind, { requirements: requirements(reason.requirementIds) });
      case "REPEATED": {
        const other = entries.get(reason.byEntryId);
        return t("REPEATED", {
          requirements: requirements(reason.requirementIds),
          other: other ? headingOf(other).title : "",
        });
      }
      case "GAP":
        return t("GAP", { months: reason.months });
      case "NO_ROOM":
        return t("NO_ROOM", { pages: reason.pages });
      case "RECENT":
      case "ALWAYS":
      case "ROOM":
      case "NO_MATCH":
      case "COMPLETE":
      case "USER":
        return t(reason.kind);
    }
  };
}
