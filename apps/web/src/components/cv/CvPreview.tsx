"use client";

import type { CvDocument, CvItem, CvPart } from "@cv/core";
import { useTranslations } from "next-intl";
import { createContext, useContext, type ReactNode } from "react";
import type { Selection } from "@/lib/cv/selection";
import { splitPhrase } from "@/lib/cv/split-phrase";
import type { WordedPart } from "@cv/core";
import { usePhotoUrl } from "@/lib/photo/use-photo";

interface Marks {
  selected: Selection | null;
  onSelect: (selection: Selection) => void;
  /** The texts to check, by key, with the words in question. */
  doubts: Map<string, string | undefined>;
  /** The one being asked about now. */
  current: string | undefined;
}

const MarksContext = createContext<Marks | null>(null);

/**
 * The CV as the employer would read it. Every text can be picked, to see its
 * reason or change it; the marks are never in the files. Sizes are in `em`, so
 * the whole sheet shrinks with the room it has.
 */
export function CvPreview({
  document,
  parts,
  current,
  selected,
  large,
  onSelect,
}: {
  document: CvDocument;
  parts: WordedPart[];
  current: string | undefined;
  selected: Selection | null;
  /** On a phone: readable size instead of the whole width of the sheet. */
  large: boolean;
  onSelect: (selection: Selection) => void;
}) {
  const t = useTranslations("Cv");
  const doubts = new Map(
    parts
      .filter(({ worded }) => worded.status === "check")
      .map(({ key, worded }) => [key, worded.added]),
  );
  const { name, headline, contact, contactAsList, summary, sections } = document;
  return (
    <MarksContext value={{ selected, onSelect, doubts, current }}>
      <div className="@container">
        <section
          aria-label={t("preview")}
          className={`min-h-[60em] bg-white p-[3.4em] font-cv leading-[1.43] text-black shadow-sheet ${large ? "text-[14px]" : "text-[min(14px,2.334cqw)]"}`}
        >
          {document.photo && <PreviewPhoto />}
          {name === "" ? (
            // Without a name the sheet still needs its heading, for those who can't see it.
            <h2 className="sr-only">{t("preview")}</h2>
          ) : (
            <h2 className="text-[2em] leading-tight font-bold">
              <Text row="contact" part="contact.title" text={name} />
            </h2>
          )}
          {headline !== "" && (
            <p className="text-[1.15em]">
              <Text row="contact" part="contact.place" text={headline} />
            </p>
          )}
          {contactAsList ? (
            contact.map(({ label, value }) => (
              <p key={label} className="break-words">
                {label}: {value}
              </p>
            ))
          ) : (
            <p className="mt-[0.15em] break-words">
              {contact.map(({ value }) => value).join(" | ")}
            </p>
          )}
          {summary && (
            <>
              <SectionTitle text={summary.title} />
              <p className="mt-[0.4em]">
                <Text row="summary" part="summary" text={summary.text} opens />
              </p>
            </>
          )}
          {sections.map((section) => (
            <div key={section.kind}>
              <SectionTitle text={section.title} />
              {section.inline ? (
                <p className="mt-[0.4em]">
                  {section.items.map((item, index) => (
                    <span key={item.id}>
                      {index > 0 && ", "}
                      <Text row={item.id} part={`${item.id}.title`} text={item.title} />
                    </span>
                  ))}
                </p>
              ) : (
                section.items.map((item) => (
                  <div key={item.id} className="mt-[0.7em]">
                    <div className="flex flex-wrap justify-between gap-x-[1em]">
                      <h4 className="font-bold">
                        <Text row={item.id} part={`${item.id}.title`} text={item.title} />
                      </h4>
                      <p>{item.dates}</p>
                    </div>
                    {item.place !== "" && (
                      <p>
                        <Text row={item.id} part={`${item.id}.place`} text={item.place} />
                      </p>
                    )}
                    <Body block={item} />
                    {item.parts.map((part) => (
                      <div key={part.id} className="mt-[0.35em]">
                        <div className="flex flex-wrap justify-between gap-x-[1em]">
                          <h5 className="font-bold">
                            <Text row={part.id} part={`${part.id}.client`} text={part.title} />
                          </h5>
                          <p>{part.dates}</p>
                        </div>
                        <Body block={part} />
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          ))}
          {document.privacyLine !== null && (
            <p className="mt-[2em] text-[0.8em]">{document.privacyLine}</p>
          )}
        </section>
      </div>
    </MarksContext>
  );
}

/** What stands under a heading: the line about the employer, client or project, then what was done. */
function Body({ block: { id: row, context, statements } }: { block: CvItem | CvPart }) {
  return (
    <>
      {context !== "" && (
        <p>
          <Text row={row} part={`${row}.context`} text={context} opens />
        </p>
      )}
      {statements.length > 0 && (
        <ul className="mt-[0.15em] list-disc space-y-[0.15em] pl-[1.3em]">
          {statements.map(({ id, text }) => (
            <li key={id}>
              <Text row={row} part={id} text={text} opens />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** A text to pick. With `opens`, picking it also opens its wording. */
function Text({
  row,
  part,
  text,
  opens = false,
}: {
  row: string;
  part: string;
  text: string;
  opens?: boolean;
}) {
  const marks = useContext(MarksContext);
  if (marks === null) return text;
  const { selected, onSelect, doubts, current } = marks;
  const picked =
    selected?.row === row && (selected.part === null ? !opens : selected.part === part);
  return (
    <button
      type="button"
      data-line={picked ? "selected" : undefined}
      onClick={() => onSelect({ row, part: opens ? part : null })}
      className={`inline cursor-pointer text-left [font:inherit] hover:bg-pencil-tint ${picked ? "outline-2 outline-offset-2 outline-pencil" : ""}`}
    >
      {doubts.has(part) ? (
        <Doubt text={text} words={doubts.get(part)} current={current === part} />
      ) : (
        text
      )}
    </button>
  );
}

function Doubt({
  text,
  words,
  current,
}: {
  text: string;
  words: string | undefined;
  current: boolean;
}) {
  const found = splitPhrase(text, words) ?? { before: "", match: text, after: "" };
  return (
    <>
      {found.before}
      <mark
        data-doubt={current ? "current" : undefined}
        className={`border-b-2 border-check text-black ${current ? "bg-check-tint" : "bg-transparent"}`}
      >
        {found.match}
      </mark>
      {found.after}
    </>
  );
}

function SectionTitle({ text }: { text: string }): ReactNode {
  return <h3 className="mt-[1.3em] border-b border-black text-[1.08em] font-bold">{text}</h3>;
}

function PreviewPhoto() {
  const t = useTranslations("Photo");
  const url = usePhotoUrl();
  if (url === null) return null;
  // Made in the browser from the user's own data, so there is nothing for Next.js to optimise.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={t("alt")}
      className="float-right ml-[1em] h-[9.5em] w-[7.6em] object-cover"
    />
  );
}
