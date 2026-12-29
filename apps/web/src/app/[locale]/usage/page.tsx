import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { UsagePage } from "@/components/usage/UsagePage";
import { PageFrame } from "@/components/PageFrame";
import { SignedInArea } from "@/components/SignedInArea";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Usage"))("title") };
}

export default async function UsageRoute() {
  const t = await getTranslations("Usage");
  return (
    <PageFrame title={t("title")}>
      <SignedInArea>
        <UsagePage />
      </SignedInArea>
    </PageFrame>
  );
}
