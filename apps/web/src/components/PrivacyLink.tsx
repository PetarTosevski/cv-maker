import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LINK } from "./TextButton";

/** Leads to the page about personal data, from every place where someone starts giving it. */
export function PrivacyLink() {
  const t = useTranslations("Privacy");
  return (
    <Link href="/privacy" className={LINK}>
      {t("link")}
    </Link>
  );
}
