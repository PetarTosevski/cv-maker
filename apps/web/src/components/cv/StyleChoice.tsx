"use client";

import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import { hasNumber } from "@cv/core";
import { WritingStyle, type CvPlan, type ProfileSnapshot } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { ChoiceField } from "@/components/ChoiceField";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Link } from "@/i18n/navigation";
import { useSave } from "@/lib/use-save";

const LABEL = { auto: "auto_style", xyz: "xyz", car: "car" } as const;

/** How the lines are written. Says openly where XYZ has no number to work with. */
export function StyleChoice({
  cvId,
  style,
  plan,
  snapshot,
}: {
  cvId: Id<"tailoredCvs">;
  style: WritingStyle;
  plan: CvPlan;
  snapshot: ProfileSnapshot;
}) {
  const t = useTranslations("Cv");
  const tProblem = useTranslations("Problem");
  const setStyle = useMutation(api.cvs.setStyle);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  const shown = new Set(plan.items.flatMap(({ statementIds }) => statementIds));
  const withoutNumber = snapshot.entries
    .flatMap(({ entry }) => entry.statements)
    .filter((statement) => shown.has(statement.id) && !hasNumber(statement)).length;

  return (
    <ChoiceField
      label={t("style")}
      hint={t("styleHint")}
      value={style}
      options={WritingStyle.options.map((value) => ({ value, label: t(LABEL[value]) }))}
      busy={busy}
      onChoose={(value) => void save(() => setStyle({ id: cvId, style: value }))}
    >
      {style === "xyz" && withoutNumber > 0 && (
        <p className="mt-2 max-w-prose">
          {t("xyzMissing", { count: withoutNumber })}{" "}
          <Link href="/profile" className="text-accent underline underline-offset-4">
            {t("xyzHelp")}
          </Link>
        </p>
      )}
      <ErrorMessage text={error && tProblem(error)} />
    </ChoiceField>
  );
}
