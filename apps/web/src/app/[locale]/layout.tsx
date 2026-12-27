import { ConvexAuthNextjsServerProvider } from "@convex-dev/auth/nextjs/server";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { BackendProvider } from "@/components/BackendProvider";
import { Header } from "@/components/Header";
import { toLocale } from "@/i18n/locale";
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

  return (
    <ConvexAuthNextjsServerProvider shouldHandleCode={false}>
      <html lang={locale}>
        <body className="min-h-dvh bg-desk font-sans text-ink antialiased">
          <NextIntlClientProvider>
            <BackendProvider>
              <Header />
              <main className="px-4 pt-6 pb-16 md:px-6">{children}</main>
            </BackendProvider>
          </NextIntlClientProvider>
        </body>
      </html>
    </ConvexAuthNextjsServerProvider>
  );
}
