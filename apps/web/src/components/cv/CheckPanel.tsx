"use client";

import type { Id } from "@cv/backend/data-model";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Icon } from "@/components/Icon";
import { Message } from "@/components/Message";
import { splitPhrase } from "@/lib/cv/split-phrase";
import { useReword } from "@/lib/cv/use-reword";
import type { WordedPart } from "@cv/core";
import { WordingForm } from "./WordingForm";

/** The lines that may claim more than the profile says, one at a time. */
export function CheckPanel({
  cvId,
  parts,
  index,
  onMove,
}: {
  cvId: Id<"tailoredCvs">;
  parts: WordedPart[];
  index: number;
  onMove: (index: number) => void;
}) {
  const t = useTranslations("Cv");
  const part = parts[index];
  if (part === undefined) {
    return (
      <Message kind="done" role="status">
        {t("allSettled")}
      </Message>
    );
  }
  const step = (by: number) => onMove((index + by + parts.length) % parts.length);
  return (
    <section
      aria-labelledby="check"
      data-check=""
      className="border border-t-3 border-rule-soft border-t-check bg-paper p-4"
    >
      <h2 id="check" className="type-heading flex items-center gap-2 text-check">
        <Icon name="question" />
        {t("checkTitle")}
      </h2>
      <div className="flex min-h-11 items-center justify-between">
        <p role="status" className="font-semibold text-check">
          {t("checkCount", { number: index + 1, total: parts.length })}
        </p>
        {parts.length > 1 && (
          <div className="flex text-pencil">
            {(["left", "right"] as const).map((side) => (
              <button
                key={side}
                type="button"
                aria-label={t(side === "left" ? "checkBefore" : "checkNext")}
                onClick={() => step(side === "left" ? -1 : 1)}
                className="flex size-11 items-center justify-center rounded hover:bg-pencil-tint"
              >
                <Icon name={side} />
              </button>
            ))}
          </div>
        )}
      </div>
      <Check key={part.key} cvId={cvId} part={part} />
    </section>
  );
}

function Check({ cvId, part }: { cvId: Id<"tailoredCvs">; part: WordedPart }) {
  const t = useTranslations("Cv");
  const tProfile = useTranslations("Profile");
  const tProblem = useTranslations("Problem");
  const [editing, setEditing] = useState(false);
  const reword = useReword(cvId, part, () => setEditing(false));
  const { busy, error, change } = reword;
  const { own, removes } = part;
  const { text, added } = part.worded;
  const found = splitPhrase(text, added);
  const removeHint = !removes
    ? ("originalHint" as const)
    : part.part.kind === "summary"
      ? ("removeHint" as const)
      : ("removeLineHint" as const);

  return (
    <>
      <h3 className="mt-1 font-serif text-xl/7 font-semibold text-balance">
        {added === undefined ? t("checkLine") : t("checkWords", { added })}
      </h3>
      <p className="mt-2 break-words">
        {t("cvSays")}{" "}
        {found ? (
          <>
            {found.before}
            <mark className="bg-check-tint text-ink">{found.match}</mark>
            {found.after}
          </>
        ) : (
          text
        )}
      </p>
      {own !== undefined && <p className="mt-2 break-words">{t("youWrote", { text: own })}</p>}
      <p className="mt-2 text-sm text-ink-quiet">{t("checkIntro")}</p>
      {editing ? (
        <WordingForm part={part} reword={reword} onClose={() => setEditing(false)} />
      ) : (
        <>
          <div className="mt-3 divide-y divide-field overflow-hidden rounded border border-field">
            <Answer
              title={t("confirm")}
              hint={t("confirmHint")}
              busy={busy}
              onChoose={() => change({ kind: "confirm" })}
            />
            {(own !== undefined || removes) && (
              <Answer
                title={removes ? t("removeSummary") : t("original")}
                hint={t(removeHint)}
                busy={busy}
                onChoose={() => change({ kind: "original" })}
              />
            )}
            <Answer
              title={tProfile("edit")}
              hint={t("editHint")}
              busy={busy}
              onChoose={() => setEditing(true)}
            />
          </div>
          <ErrorMessage text={error && tProblem(error)} />
        </>
      )}
    </>
  );
}

/** The answers have the same weight: the app doesn't lead the user to one of them. */
function Answer({
  title,
  hint,
  busy,
  onChoose,
}: {
  title: string;
  hint: string;
  busy: boolean;
  onChoose: () => void;
}) {
  return (
    <button
      type="button"
      disabled={busy}
      onClick={onChoose}
      className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left -outline-offset-3 hover:bg-pencil-tint disabled:bg-panel"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-pencil">{title}</span>
        {/* Keeps the two lines apart when read out. */}
        <span className="block">{hint}</span>
      </span>
      <Icon name="right" className="text-pencil" />
    </button>
  );
}
