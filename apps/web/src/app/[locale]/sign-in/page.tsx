import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SignInFlow } from "@/components/sign-in/SignInFlow";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("SignIn"))("title") };
}

export default function SignInPage() {
  return (
    <div className="max-w-md">
      <SignInFlow />
    </div>
  );
}
