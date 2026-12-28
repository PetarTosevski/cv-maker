import { Importance, type Requirement } from "@cv/protocol";
import { useTranslations } from "next-intl";

/** What a job asks for, keeping what the employer said apart from what is assumed. */
export function RequirementList({ requirements }: { requirements: Requirement[] }) {
  const t = useTranslations("Jobs");
  return (
    <div className="mt-4 grid gap-6 sm:grid-cols-2">
      {Importance.options.map((importance) => {
        const items = requirements.filter((item) => item.importance === importance);
        // Every job has must-haves and extras to think about; the other groups only if it names any.
        if (items.length === 0 && importance !== "must" && importance !== "nice") return null;
        return (
          <div key={importance}>
            <h3 className="font-semibold">{t(importance)}</h3>
            {importance === "trait" && <p className="text-sm text-ink-quiet">{t("traitNote")}</p>}
            {items.length === 0 ? (
              <p className="mt-2 text-ink-quiet">{t("none")}</p>
            ) : (
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {items.map(({ id, text, basis }) => (
                  <li key={id}>
                    {text}
                    {basis === "assumed" && (
                      <>
                        {" "}
                        <span className="inline-block rounded border border-dashed border-field px-1.5 text-sm text-ink-quiet">
                          {t("assumed")}
                        </span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
