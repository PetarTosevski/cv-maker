import { useTranslations } from "next-intl";
import type { Tab } from "@/lib/cv/selection";

const TABS = ["check", "reasons", "job", "settings"] as const satisfies Tab[];

/** What stands beside the CV where there is no room for everything: at the bottom of a phone. */
export function CvTabs({
  tab,
  doubts,
  onChoose,
}: {
  tab: Tab;
  doubts: number;
  onChoose: (tab: Tab) => void;
}) {
  const t = useTranslations("CvTab");
  return (
    <nav
      aria-label={t("label")}
      className="grid grid-cols-4 border-rule-soft bg-panel max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-10 max-lg:border-t lg:border wide:hidden"
    >
      {TABS.map((name) => (
        <button
          key={name}
          type="button"
          aria-current={tab === name ? "true" : undefined}
          onClick={() => onChoose(name)}
          className="min-h-14 border-t-3 border-transparent px-1 -outline-offset-3 aria-[current]:border-pencil aria-[current]:font-semibold aria-[current]:text-pencil"
        >
          {name === "check" && doubts > 0 ? t("checkCount", { count: doubts }) : t(name)}
        </button>
      ))}
    </nav>
  );
}
