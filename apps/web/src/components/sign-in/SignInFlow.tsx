"use client";

import { useConvexAuth } from "convex/react";
import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { CodeStep } from "./CodeStep";
import { EmailStep } from "./EmailStep";

/** The visitor's email, then the code sent to it. Anyone signed in goes to their profile. */
export function SignInFlow() {
  const [email, setEmail] = useState<string | null>(null);
  const { isAuthenticated } = useConvexAuth();
  const router = useRouter();
  useEffect(() => {
    if (isAuthenticated) router.replace("/profile");
  }, [isAuthenticated, router]);

  return email === null ? (
    <EmailStep onSent={setEmail} />
  ) : (
    <CodeStep email={email} onChangeEmail={() => setEmail(null)} />
  );
}
