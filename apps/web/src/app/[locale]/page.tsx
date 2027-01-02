import { getTranslations } from "next-intl/server";
import { Note } from "@/components/Annotated";
import { PageFrame } from "@/components/PageFrame";
import { PrivacyLink } from "@/components/PrivacyLink";
import { Example } from "@/components/start/Example";
import { StartButton } from "@/components/start/StartButton";

const STEPS = ["tell", "jobs", "get"] as const;
const PROMISES = ["sources", "asks", "never"] as const;

export default async function HomePage() {
  const t = await getTranslations("Home");
  return (
    <PageFrame>
      <div className="grid items-start gap-x-12 gap-y-10 py-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <div>
          <h1 className="type-title sm:text-[2.5rem]/[3rem]">{t("title")}</h1>
          <p className="mt-4 text-lg">{t("intro")}</p>
          <StartButton />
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
    </PageFrame>
  );
}
