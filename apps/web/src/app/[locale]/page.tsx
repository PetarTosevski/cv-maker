import { getTranslations } from "next-intl/server";
import { Note } from "@/components/Annotated";
import { buttonClass } from "@/components/Button";
import { PageFrame } from "@/components/PageFrame";
import { PrivacyLink } from "@/components/PrivacyLink";
import { Example } from "@/components/start/Example";
import { Link } from "@/i18n/navigation";

const STEPS = ["tell", "jobs", "get"] as const;
const PROMISES = ["sources", "asks", "never"] as const;

export default async function HomePage() {
  const t = await getTranslations("Home");
  const start = (
    <Link href="/sign-in" className={buttonClass("primary")}>
      {t("start")}
    </Link>
  );
  return (
    <PageFrame>
      <div className="grid items-start gap-x-12 gap-y-10 py-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <div>
          <h1 className="type-title sm:text-[2.5rem]/[3rem]">{t("title")}</h1>
          <p className="mt-4 text-lg">{t("intro")}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            {start}
            <span className="text-sm text-ink-quiet">{t("noPassword")}</span>
          </div>
        </div>
        <Example />
      </div>
      <ol className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step} className="border-t border-rule pt-3">
            <span aria-hidden="true" className="font-serif text-2xl text-pencil">
              {index + 1}
            </span>
            <h2 className="font-semibold">{t(`${step}Title`)}</h2>
            <p>{t(`${step}Text`)}</p>
          </li>
        ))}
      </ol>
      <div className="mt-14 grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,45rem)_minmax(0,20rem)]">
        <div>
          <h2 className="type-heading">{t("honestTitle")}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            {PROMISES.map((promise) => (
              <li key={promise}>{t(promise)}</li>
            ))}
          </ul>
        </div>
        <Note title={t("dataTitle")}>
          {t("dataText")} <PrivacyLink />
        </Note>
      </div>
      <div className="mt-10">{start}</div>
    </PageFrame>
  );
}
