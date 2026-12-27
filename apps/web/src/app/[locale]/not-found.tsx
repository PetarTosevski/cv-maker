import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFoundPage() {
  const t = await getTranslations("NotFound");
  return (
    <>
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <p className="mt-3 max-w-prose text-muted">{t("intro")}</p>
      <Link
        href="/"
        className="mt-5 inline-flex min-h-11 items-center text-accent underline underline-offset-4"
      >
        {t("home")}
      </Link>
    </>
  );
}
