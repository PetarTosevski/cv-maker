import { headingOf } from "@cv/core";
import type { Entry, PlanItem, TargetBrief } from "@cv/protocol";
import { useFormatter, useTranslations } from "next-intl";

/** Turns the reason of a decision into a sentence. */
export function useReason(entries: Map<string, Entry>, brief: TargetBrief) {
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
