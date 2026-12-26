import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { FindJobs } from "@/components/find/FindJobs";
import { SignedInArea } from "@/components/SignedInArea";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Find"))("title") };
}

export default async function FindRoute() {
  const t = await getTranslations("Find");
  return (
    <>
      <h1 className="mb-3 text-3xl font-semibold">{t("title")}</h1>
      <SignedInArea>
        <FindJobs />
      </SignedInArea>
    </>
  );
}
