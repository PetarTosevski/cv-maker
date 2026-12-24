import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ProfileOverview } from "@/components/ProfileOverview";
import { SignedInArea } from "@/components/SignedInArea";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Profile"))("title") };
}

export default async function ProfilePage() {
  const t = await getTranslations("Profile");
  return (
    <>
      <h1 className="mb-3 text-3xl font-semibold">{t("title")}</h1>
      <SignedInArea>
        <ProfileOverview />
      </SignedInArea>
    </>
  );
}
