import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageFrame } from "@/components/PageFrame";
import { SignInFlow } from "@/components/sign-in/SignInFlow";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("SignIn"))("pageTitle") };
}

export default function SignInPage() {
  return (
    <PageFrame>
      <SignInFlow />
    </PageFrame>
  );
}
