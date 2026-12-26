import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CvPage } from "@/components/cv/CvPage";
import { SignedInArea } from "@/components/SignedInArea";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Cv"))("preview") };
}

export default async function CvRoute({ params }: PageProps<"/[locale]/jobs/[id]">) {
  const { id } = await params;
  return (
    <SignedInArea>
      <CvPage targetId={id} />
    </SignedInArea>
  );
}
