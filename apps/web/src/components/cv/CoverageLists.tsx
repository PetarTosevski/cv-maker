import type { TargetBrief } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { Block } from "./Block";

/** What the job asks for and the CV doesn't show, or only partly. Said openly, never filled in. */
export function CoverageLists({
  brief,
  unmetIds,
  partlyIds,
}: {
  brief: TargetBrief;
  unmetIds: string[];
  partlyIds: string[];
}) {
  const t = useTranslations("Cv");
  if (unmetIds.length + partlyIds.length === 0) return <p className="mt-10">{t("allMet")}</p>;
  return (
    <>
      {unmetIds.length > 0 && (
        <Block title={t("unmetTitle")} intro={t("unmetIntro")}>
          <Requirements brief={brief} ids={unmetIds} />
        </Block>
      )}
      {partlyIds.length > 0 && (
        <Block title={t("partlyTitle")} intro={t("partlyIntro")}>
          <Requirements brief={brief} ids={partlyIds} />
        </Block>
      )}
    </>
  );
}

function Requirements({ brief, ids }: { brief: TargetBrief; ids: string[] }) {
  const t = useTranslations("Jobs");
  return (
    <ul className="mt-3 list-disc space-y-1 pl-5">
      {brief.requirements
        .filter(({ id }) => ids.includes(id))
        .map(({ id, text, importance }) => (
          <li key={id}>
            {text} <span className="text-sm text-muted">({t(importance).toLowerCase()})</span>
          </li>
        ))}
    </ul>
  );
}
