import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AccountControls } from "./AccountControls";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MainMenu, PhoneMenu } from "./MainMenu";

export function Header() {
  const t = useTranslations("App");
  return (
    <header className="relative z-20 border-b border-rule-soft bg-paper">
      <div className="flex min-h-15 items-center gap-x-7 px-4 md:px-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center font-serif text-xl font-semibold whitespace-nowrap md:text-[1.375rem]"
        >
          {t("name")}
        </Link>
        <MainMenu />
        <div className="ml-auto flex items-center gap-x-2 md:gap-x-5">
          <LanguageSwitcher />
          <AccountControls />
          <PhoneMenu />
        </div>
      </div>
    </header>
  );
}
