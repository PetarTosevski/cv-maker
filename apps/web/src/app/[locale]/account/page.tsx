import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AccountPage } from "@/components/account/AccountPage";
import { PageFrame } from "@/components/PageFrame";
import { SignedInArea } from "@/components/SignedInArea";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Account"))("title") };
}

export default async function AccountRoute() {
  const t = await getTranslations("Account");
  return (
    <PageFrame title={t("title")}>
      <SignedInArea>
        <AccountPage />
      </SignedInArea>
    </PageFrame>
  );
}
