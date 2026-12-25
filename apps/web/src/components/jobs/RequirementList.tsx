import type { Requirement } from "@cv/protocol";
import { useTranslations } from "next-intl";

/** What a job asks for, keeping what the employer said apart from what is assumed. */
export function RequirementList({ requirements }: { requirements: Requirement[] }) {
  const t = useTranslations("Jobs");
  return (
    <>
      <div className="mt-4 grid gap-6 sm:grid-cols-2">
        {(["must", "nice"] as const).map((importance) => {
          const items = requirements.filter((item) => item.importance === importance);
          return (
            <div key={importance}>
              <h3 className="font-medium">{t(importance)}</h3>
              {items.length === 0 ? (
                <p className="mt-2 text-muted">{t("none")}</p>
              ) : (
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {items.map(({ id, text, basis }) => (
                    <li key={id}>
                      {text}
                      {basis === "assumed" && (
                        <span className="text-sm text-muted"> ({t("assumed")})</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
      {requirements.some(({ basis }) => basis === "assumed") && (
        <p className="mt-4 max-w-prose text-sm text-muted">{t("assumedNote")}</p>
      )}
    </>
  );
}
