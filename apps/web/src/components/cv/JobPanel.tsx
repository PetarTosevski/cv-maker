import { jobFit } from "@cv/core";
import type { CvPlan, TargetBrief } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/Icon";
import { FitSummary } from "./FitSummary";
import { Panel } from "./Panel";

const STATES = [
  { state: "notShown", icon: "none" },
  { state: "partlyShown", icon: "half" },
  { state: "isShown", icon: "full" },
] as const;

/** What the job asks for and how far the CV shows it. Gaps are said openly, never filled in. */
export function JobPanel({ brief, plan }: { brief: TargetBrief; plan: CvPlan }) {
  const t = useTranslations("Cv");
  const tJobs = useTranslations("Jobs");
  const stateOf = (id: string) =>
    plan.unmetIds.includes(id)
      ? "notShown"
      : plan.partlyIds.includes(id)
        ? "partlyShown"
        : "isShown";
  const fit = jobFit(brief.requirements, plan);
  return (
    <Panel title={t("jobTitle")} intro={t(plan.unmetIds.length > 0 ? "unmetIntro" : "allMet")}>
      {fit && <FitSummary fit={fit} />}
      <ul className="mt-3">
        {STATES.flatMap(({ state, icon }) =>
          brief.requirements
            // A personal quality is not something a CV shows or fails to show.
            .filter(({ id, importance }) => importance !== "trait" && stateOf(id) === state)
            .map(({ id, text, importance }) => (
              <li key={id} className="flex gap-2 border-t border-rule py-2">
                <Icon name={icon} className="mt-0.5 text-pencil" />
                <span className="min-w-0 break-words">
                  <strong className="font-semibold">{t(state)}</strong> {text}{" "}
                  <span className="text-ink-quiet">({tJobs(importance).toLowerCase()})</span>
                </span>
              </li>
            )),
        )}
      </ul>
      {plan.partlyIds.length > 0 && (
        <p className="border-t border-rule pt-2 text-sm text-ink-quiet">{t("partlyIntro")}</p>
      )}
    </Panel>
  );
}
