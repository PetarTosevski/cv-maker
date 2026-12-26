import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AccountPage } from "@/components/account/AccountPage";
import { SignedInArea } from "@/components/SignedInArea";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Account"))("title") };
}

export default async function AccountRoute() {
  const t = await getTranslations("Account");
  return (
    <>
      <h1 className="mb-3 text-3xl font-semibold">{t("title")}</h1>
      <SignedInArea>
        <AccountPage />
      </SignedInArea>
    </>
  );
}
