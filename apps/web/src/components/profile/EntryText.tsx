import type { EntryDraft } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { describeEntry } from "@/lib/profile/describe-entry";

/** One entry as text: what, where, when, and what was done there. */
export function EntryText({ draft: { details, statements } }: { draft: EntryDraft }) {
  const t = useTranslations("Profile");
  const tField = useTranslations("Field");
  const { name, place, dates } = describeEntry(details, t("present"));
  const level = details.kind === "language" ? details.level : undefined;
  const facts = [...place, level === "native" ? tField("native") : level, dates].filter(Boolean);

  return (
    <div className="min-w-0 max-w-prose flex-1 basis-64 py-2 break-words">
      <h3 className="font-medium">{name}</h3>
      {facts.length > 0 && <p className="text-muted">{facts.join(" · ")}</p>}
      {statements.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {statements.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
