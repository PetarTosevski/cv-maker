import { getTranslations } from "next-intl/server";
import { PageFrame } from "@/components/PageFrame";
import { LINK } from "@/components/TextButton";
import { Link } from "@/i18n/navigation";

export default async function NotFoundPage() {
  const t = await getTranslations("NotFound");
  return (
    <PageFrame title={t("title")}>
      <p className="mt-3 max-w-prose text-ink-quiet">{t("intro")}</p>
      <Link href="/" className={`${LINK} mt-5`}>
        {t("home")}
      </Link>
    </PageFrame>
  );
}
