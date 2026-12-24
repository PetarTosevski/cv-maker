import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { toLocale } from "@/i18n/locale";
import { routing } from "@/i18n/routing";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "App" });
  return {
    title: { default: t("name"), template: `%s | ${t("name")}` },
    description: t("description"),
    // Private until the public launch.
    robots: { index: false, follow: false },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const locale = toLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations("App");

  return (
    <html lang={locale}>
      <body className="min-h-dvh bg-paper font-sans text-ink antialiased">
        <NextIntlClientProvider>
          <header className="border-b border-line">
            <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-3">
              <span className="font-semibold">{t("name")}</span>
              <LanguageSwitcher />
            </div>
          </header>
          <main className="mx-auto max-w-4xl px-5 py-16">{children}</main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
