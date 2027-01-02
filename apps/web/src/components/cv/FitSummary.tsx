import type { JobFit } from "@cv/protocol";
import { useTranslations } from "next-intl";

const FILLED = { strong: 4, good: 3, partial: 2, weak: 1 } as const;

/** How far the CV shows what the job asks for: a word, and the counts behind it. */
export function FitSummary({ fit }: { fit: JobFit }) {
  const t = useTranslations("Fit");
  return (
    <div className="mt-3 border border-rule-soft bg-paper p-4">
      <p className="text-lg font-semibold">{t(fit.level)}</p>
      <div aria-hidden="true" className="mt-2 flex gap-1">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={`h-2 flex-1 border border-pencil ${step <= FILLED[fit.level] ? "bg-pencil" : ""}`}
          />
        ))}
      </div>
      {(["must", "other"] as const).map(
        (group) =>
          fit[group].total > 0 && (
            <p key={group} className="mt-2">
              {t(group, fit[group])}
              {fit[group].partly > 0 && ` ${t("partly", { count: fit[group].partly })}`}
            </p>
          ),
      )}
      <p className="mt-2 text-sm text-ink-quiet">
        {t("meaning")} {fit.assumed && t("assumed")}
      </p>
    </div>
  );
}
