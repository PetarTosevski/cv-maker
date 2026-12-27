import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ProfileEditor } from "@/components/profile/ProfileEditor";
import { PageFrame } from "@/components/PageFrame";
import { SignedInArea } from "@/components/SignedInArea";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Profile"))("title") };
}

export default async function ProfilePage() {
  const t = await getTranslations("Profile");
  return (
    <PageFrame title={t("title")}>
      <SignedInArea>
        <ProfileEditor />
      </SignedInArea>
    </PageFrame>
  );
}
