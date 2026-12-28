import type { ContactDraft } from "@cv/protocol";

/** Contact details as text. */
export function ContactText({ contact }: { contact: ContactDraft }) {
  const { fullName, headline, email, phone, location, link, link2 } = contact;
  return (
    <div className="min-w-0 py-2 break-words">
      <p className="font-semibold">{fullName}</p>
      {headline !== undefined && <p>{headline}</p>}
      <p className="text-ink-quiet">
        {[email, phone, location, link, link2].filter(Boolean).join(" · ")}
      </p>
    </div>
  );
}
