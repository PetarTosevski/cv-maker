import { getTranslations } from "next-intl/server";

export default async function HomePage() {
  const t = await getTranslations("Home");
  return (
    <>
      <h1 className="max-w-2xl text-4xl font-semibold text-balance">{t("title")}</h1>
      <p className="mt-5 max-w-prose text-lg text-muted">{t("intro")}</p>
      <p className="mt-10 max-w-prose border-t border-line pt-5 text-muted">{t("status")}</p>
    </>
  );
}
