import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { JobsPage } from "@/components/jobs/JobsPage";
import { SignedInArea } from "@/components/SignedInArea";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Jobs"))("title") };
}

export default async function JobsRoute() {
  const t = await getTranslations("Jobs");
  return (
    <>
      <h1 className="mb-3 text-3xl font-semibold">{t("title")}</h1>
      <SignedInArea>
        <JobsPage />
      </SignedInArea>
    </>
  );
}
