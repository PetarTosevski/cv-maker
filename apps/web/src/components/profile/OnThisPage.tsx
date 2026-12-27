import type { Entry } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { LINK } from "@/components/TextButton";
import { ENTRY_KINDS } from "@/lib/profile/entry-fields";

/** Links to the parts of a long profile, with how much is in each. */
export function OnThisPage({ entries }: { entries: { entry: Entry }[] }) {
  const t = useTranslations("Profile");
  const tKind = useTranslations("EntryKind");
  return (
    <nav aria-label={t("onPage")} className="border-t border-rule pt-2 max-lg:hidden">
      <p className="text-sm font-semibold text-ink-quiet">{t("onPage")}</p>
      <ul>
        {ENTRY_KINDS.map((kind) => (
          <li key={kind}>
            <a href={`#${kind}`} className={LINK}>
              {t("count", {
                name: tKind(kind),
                count: entries.filter(({ entry }) => entry.details.kind === kind).length,
              })}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
