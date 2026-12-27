import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { FindJobs } from "@/components/find/FindJobs";
import { PageFrame } from "@/components/PageFrame";
import { SignedInArea } from "@/components/SignedInArea";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Find"))("title") };
}

export default async function FindRoute() {
  const t = await getTranslations("Find");
  return (
    <PageFrame title={t("title")}>
      <SignedInArea>
        <FindJobs />
      </SignedInArea>
    </PageFrame>
  );
}
