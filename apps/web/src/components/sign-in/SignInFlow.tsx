"use client";

import { useState } from "react";
import { CodeStep } from "./CodeStep";
import { EmailStep } from "./EmailStep";

/** Which step the visitor is on: their email, then the code sent to it. */
export function SignInFlow() {
  const [email, setEmail] = useState<string | null>(null);
  return email === null ? (
    <EmailStep onSent={setEmail} />
  ) : (
    <CodeStep email={email} onChangeEmail={() => setEmail(null)} />
  );
}
