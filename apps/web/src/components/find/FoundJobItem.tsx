"use client";

import type { FoundJob, SearchCountry } from "@cv/protocol";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { TextButton } from "@/components/TextButton";
import { AddFoundJob } from "./AddFoundJob";

export function FoundJobItem({ job, country }: { job: FoundJob; country: SearchCountry }) {
  const t = useTranslations("Find");
  const format = useFormatter();
  const [step, setStep] = useState<"look" | "add" | "added">("look");
  const { title, employer, place, extract, link, postedOn, salary } = job;
  const money = (amount: number) =>
    format.number(amount, {
      style: "currency",
      currency: salary?.currency ?? "EUR",
      maximumFractionDigits: 0,
    });
  const posted = format.dateTime(new Date(`${postedOn}T12:00:00Z`), { dateStyle: "medium" });

  return (
    <li className="border-t border-line py-5">
      <div className="max-w-prose break-words">
        <h3 className="text-lg font-medium">{title}</h3>
        <p>{[employer, place].filter(Boolean).join(" · ")}</p>
        {salary && (
          <p>
            {salary.min === salary.max
              ? t("salaryOne", { amount: money(salary.min) })
              : t("salary", { min: money(salary.min), max: money(salary.max) })}
          </p>
        )}
        <p className="text-sm text-muted">{t("posted", { date: posted })}</p>
        <p className="mt-2">{extract}</p>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-6">
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("readNamed", { title })}
          className="inline-flex min-h-11 items-center text-accent underline underline-offset-4"
        >
          {t("read")}
        </a>
        {step === "look" && (
          <TextButton aria-label={t("chooseNamed", { title })} onClick={() => setStep("add")}>
            {t("choose")}
          </TextButton>
        )}
        {/* Adzuna's terms ask for this on every ad, at least 116 by 23 pixels. */}
        <a
          href={new URL("/", link).href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 min-w-29 items-center text-muted underline underline-offset-4"
        >
          {t("by")}
        </a>
      </div>
      {step === "add" && (
        <AddFoundJob
          job={job}
          country={country}
          onAdded={() => setStep("added")}
          onCancel={() => setStep("look")}
        />
      )}
      {step === "added" && (
        <p role="status" className="mt-2 font-medium">
          {t("added")}
        </p>
      )}
    </li>
  );
}
