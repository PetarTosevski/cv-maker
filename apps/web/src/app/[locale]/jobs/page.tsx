import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { JobsPage } from "@/components/jobs/JobsPage";
import { PageFrame } from "@/components/PageFrame";
import { SignedInArea } from "@/components/SignedInArea";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Jobs"))("title") };
}

export default async function JobsRoute() {
  const t = await getTranslations("Jobs");
  return (
    <PageFrame title={t("title")}>
      <SignedInArea>
        <JobsPage />
      </SignedInArea>
    </PageFrame>
  );
}
