import type { EntryDraft } from "@cv/protocol";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { describeEntry } from "@/lib/profile/describe-entry";

/** One entry as text: what, where, when, and what was done there. */
export function EntryText({
  draft: { details, statements },
  answers,
  action,
}: {
  draft: EntryDraft;
  /** What the user added about each statement when asked. */
  answers?: ReadonlyMap<string, string[]>;
  /** What can be done with a statement, by its place in the list. */
  action?: (index: number) => ReactNode;
}) {
  const t = useTranslations("Profile");
  const tField = useTranslations("Field");
  const tQuestions = useTranslations("Questions");
  const { name, place, dates } = describeEntry(details, {
    present: t("present"),
    about: t("about"),
  });
  const level = details.kind === "language" ? details.level : undefined;
  const setting =
    details.kind === "job" || details.kind === "project"
      ? [details.context, details.tools && `${tField("tools")}: ${details.tools}`].filter(Boolean)
      : [];
  const facts = [...place, level === "native" ? tField("native") : level, dates].filter(Boolean);

  return (
    <div className="min-w-0 max-w-prose flex-1 basis-64 py-2 break-words">
      <h3 className="font-semibold">{name}</h3>
      {facts.length > 0 && <p className="text-ink-quiet">{facts.join(" · ")}</p>}
      {setting.map((text) => (
        <p key={text} className="mt-1 text-sm whitespace-pre-line text-ink-quiet">
          {text}
        </p>
      ))}
      {statements.length > 0 && (
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {statements.map((text, index) => (
            <li key={text}>
              {text}
              {answers?.get(text)?.map((answer) => (
                <span key={answer} className="block text-sm text-ink-quiet">
                  {tQuestions("added", { answer })}
                </span>
              ))}
              {action?.(index)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
