"use client";

import { api } from "@cv/backend/api";
import type { Id } from "@cv/backend/data-model";
import { hasNumber } from "@cv/core";
import { WritingStyle, type CvPlan, type ProfileSnapshot } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Message } from "@/components/Message";
import { RadioChoice } from "@/components/RadioChoice";
import { LINK } from "@/components/TextButton";
import { Link } from "@/i18n/navigation";
import { useSave } from "@/lib/use-save";

export const STYLE_LABEL = { auto: "auto_style", xyz: "xyz", car: "car" } as const;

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
  const tHint = useTranslations("StyleHint");
  const tProblem = useTranslations("Problem");
  const setStyle = useMutation(api.cvs.setStyle);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  const [chosen, setChosen] = useState(style);
  const shown = new Set(plan.items.flatMap(({ statementIds }) => statementIds));
  const withoutNumber = snapshot.entries
    .flatMap(({ entry }) => entry.statements)
    .filter((statement) => shown.has(statement.id) && !hasNumber(statement)).length;

  return (
    <div>
      <RadioChoice
        title={t("style")}
        value={chosen}
        options={WritingStyle.options.map((value) => ({
          value,
          label: t(STYLE_LABEL[value]),
          hint: tHint(value),
        }))}
        busy={busy}
        onChoose={setChosen}
      />
      {chosen === "xyz" && withoutNumber > 0 && (
        <div className="mt-3">
          <Message kind="note">
            <p>{t("xyzMissing", { count: withoutNumber })}</p>
            <Link href="/profile#questions" className={LINK}>
              {t("xyzHelp")}
            </Link>
          </Message>
        </div>
      )}
      <p className="mt-3 text-sm text-ink-quiet">{t("styleHint")}</p>
      {/* Writing costs money and time, so it waits for a clear yes. */}
      {chosen !== style && (
        <Button
          look="primary"
          disabled={busy}
          onClick={() => void save(() => setStyle({ id: cvId, style: chosen }))}
          className="mt-3"
        >
          {t("styleApply")}
        </Button>
      )}
      <ErrorMessage text={error && tProblem(error)} />
    </div>
  );
}
