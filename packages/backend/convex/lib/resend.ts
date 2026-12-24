import type { EmailContent } from "./codeEmail";
import { backendError } from "./errors";

/** Sends one email through Resend's HTTP API. */
export async function sendWithResend(
  settings: { key: string | undefined; from: string | undefined },
  to: string,
  content: EmailContent,
): Promise<void> {
  const key = settings.key?.trim();
  const from = settings.from?.trim();
  if (!key || !from) throw backendError("EMAIL_NOT_CONFIGURED");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], ...content }),
  });
  if (!response.ok) {
    // Only the status: Resend's message can repeat the address.
    console.error(`Resend refused a sign-in email with status ${response.status}`);
    throw backendError("EMAIL_NOT_SENT");
  }
}
