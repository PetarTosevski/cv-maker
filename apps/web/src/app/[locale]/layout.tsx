import { ConvexAuthNextjsServerProvider } from "@convex-dev/auth/nextjs/server";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { AccountControls } from "@/components/AccountControls";
import { BackendProvider } from "@/components/BackendProvider";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { MainMenu } from "@/components/MainMenu";
import { toLocale } from "@/i18n/locale";
import { Link } from "@/i18n/navigation";
import "../globals.css";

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
  const t = await getTranslations("App");

  return (
    <ConvexAuthNextjsServerProvider shouldHandleCode={false}>
      <html lang={locale}>
        <body className="min-h-dvh bg-paper font-sans text-ink antialiased">
          <NextIntlClientProvider>
            <BackendProvider>
              <header className="border-b border-line">
                <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-6 px-5 py-3">
                  <div className="flex flex-wrap items-center gap-x-6">
                    <Link href="/" className="inline-flex min-h-11 items-center font-semibold">
                      {t("name")}
                    </Link>
                    <MainMenu />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-6">
                    <LanguageSwitcher />
                    <AccountControls />
                  </div>
                </div>
              </header>
              <main className="mx-auto max-w-4xl px-5 py-16">{children}</main>
            </BackendProvider>
          </NextIntlClientProvider>
        </body>
      </html>
    </ConvexAuthNextjsServerProvider>
  );
}
