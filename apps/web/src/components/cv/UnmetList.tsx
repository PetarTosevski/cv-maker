import type { TargetBrief } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { Block } from "./Block";

/** What the job asks for and the CV has nothing to show for. Said openly, never filled in. */
export function UnmetList({ brief, unmetIds }: { brief: TargetBrief; unmetIds: string[] }) {
  const t = useTranslations("Cv");
  const tJobs = useTranslations("Jobs");
  const unmet = brief.requirements.filter(({ id }) => unmetIds.includes(id));
  if (unmet.length === 0) return <p className="mt-10">{t("allMet")}</p>;
  return (
    <Block title={t("unmetTitle")} intro={t("unmetIntro")}>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        {unmet.map(({ id, text, importance }) => (
          <li key={id}>
            {text} <span className="text-sm text-muted">({tJobs(importance).toLowerCase()})</span>
          </li>
        ))}
      </ul>
    </Block>
  );
}
