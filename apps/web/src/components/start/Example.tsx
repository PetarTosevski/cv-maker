import { useTranslations } from "next-intl";
import { Icon } from "@/components/Icon";

const JOBS = [
  { name: "exampleJob1", dates: "03/2021 –" },
  { name: "exampleJob2", dates: "06/2019 – 02/2021" },
  { name: "exampleJob3", dates: "2016 – 2019" },
] as const;

/** A made-up CV with one reason beside it: what the app is about, at a glance. */
export function Example() {
  const t = useTranslations("Home");
  return (
    <figure>
      <figcaption className="text-sm text-ink-quiet">{t("exampleTitle")}</figcaption>
      <div className="mt-3 flex flex-col-reverse items-center gap-0 sm:flex-row">
        <div className="w-full border-2 border-pencil bg-paper p-3 sm:w-64 sm:shrink-0">
          <p className="flex items-center gap-2 font-semibold">
            <Icon name="half" className="text-pencil" />
            {t("exampleDecision")}
          </p>
          <p className="type-note mt-1">{t("exampleReason")}</p>
        </div>
        <div aria-hidden="true" className="h-5 w-0.5 shrink-0 bg-pencil sm:h-0.5 sm:w-6" />
        <div className="w-full bg-paper px-5 py-6 font-cv text-sm text-black shadow-sheet">
          <p className="border-b border-black font-bold">{t("exampleSection")}</p>
          <ul className="mt-1">
            {JOBS.map(({ name, dates }) => (
              <li
                key={name}
                className={`-mx-2 flex justify-between gap-3 px-2 py-1 ${name === "exampleJob2" ? "outline-2 outline-pencil" : ""}`}
              >
                <span>{t(name)}</span>
                <span className="shrink-0">{dates}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </figure>
  );
}
