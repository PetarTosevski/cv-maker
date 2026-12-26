import type { CvDocument } from "@cv/core";
import { useTranslations } from "next-intl";

/** The CV as the employer would read it. */
export function CvPreview({ document }: { document: CvDocument }) {
  const t = useTranslations("Cv");
  const { name, headline, contact, summary, sections } = document;
  return (
    <section
      aria-label={t("preview")}
      className="mt-8 border border-line bg-white px-6 py-8 text-[0.95rem] shadow-sm sm:px-12 sm:py-12"
    >
      {name !== "" && <h2 className="text-2xl font-bold">{name}</h2>}
      {headline !== "" && <p className="text-lg">{headline}</p>}
      <p className="mt-1 break-words text-muted">{contact.join(" | ")}</p>
      {summary && (
        <>
          <SectionTitle text={summary.title} />
          <p className="mt-2">{summary.text}</p>
        </>
      )}
      {sections.map((section) => (
        <div key={section.kind}>
          <SectionTitle text={section.title} />
          {section.inline ? (
            <p className="mt-2">{section.items.map(({ title }) => title).join(", ")}</p>
          ) : (
            section.items.map((item) => (
              <div key={item.id} className="mt-3">
                <div className="flex flex-wrap justify-between gap-x-4">
                  <h4 className="font-semibold">{item.title}</h4>
                  <p className="text-muted">{item.dates}</p>
                </div>
                {item.place !== "" && <p>{item.place}</p>}
                {item.statements.length > 0 && (
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {item.statements.map(({ id, text }) => (
                      <li key={id}>{text}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))
          )}
        </div>
      ))}
    </section>
  );
}

function SectionTitle({ text }: { text: string }) {
  return <h3 className="mt-6 border-b border-ink pb-1 text-lg font-bold">{text}</h3>;
}
