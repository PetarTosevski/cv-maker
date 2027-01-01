/**
 * The text of the sign-in email. It carries both languages, because the auth
 * library does not pass on which one the visitor is using.
 */
export interface EmailContent {
  subject: string;
  text: string;
  html: string;
}

const LANGUAGES = [
  {
    lang: "mk",
    enter: "Внесете го овој код во Six Seconds за да се најавите:",
    note: (minutes: number) =>
      `Кодот важи ${minutes} минути. Ако не сте се обиделе да се најавите, игнорирајте ја поракава.`,
  },
  {
    lang: "en",
    enter: "Enter this code in Six Seconds to sign in:",
    note: (minutes: number) =>
      `The code works for ${minutes} minutes. If you didn't try to sign in, ignore this email.`,
  },
] as const;

export function codeEmail(code: string, minutes: number): EmailContent {
  return {
    subject: `Six Seconds: ${code}`,
    text: LANGUAGES.map((l) => `${l.enter} ${code}\n${l.note(minutes)}\n`).join("\n"),
    html: LANGUAGES.map(
      (l) =>
        `<div lang="${l.lang}" style="font-family:system-ui,sans-serif;max-width:480px;margin-bottom:32px">` +
        `<p>${l.enter}</p>` +
        `<p style="font-size:32px;letter-spacing:6px;font-weight:700">${code}</p>` +
        `<p>${l.note(minutes)}</p></div>`,
    ).join(""),
  };
}
