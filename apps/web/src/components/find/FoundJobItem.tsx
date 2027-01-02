"use client";

import type { FoundJob, JobSearchSource, TargetCountry } from "@cv/protocol";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Icon } from "@/components/Icon";
import { LINK } from "@/components/TextButton";
import { AddFoundJob } from "./AddFoundJob";

/** What has to stand beside a job. TheirStack asks for nothing on a page for job seekers. */
const SERVICE: Record<JobSearchSource, string | null> = {
  adzuna: "Adzuna",
  jooble: "Jooble",
  kariera: "kariera.mk",
  theirstack: null,
};

export function FoundJobItem({ job, country }: { job: FoundJob; country: TargetCountry }) {
  const t = useTranslations("Find");
  const format = useFormatter();
  const [step, setStep] = useState<"look" | "add" | "added">("look");
  const { title, employer, place, extract, link, postedOn, closesOn, salary } = job;
  const money = (amount: number) =>
    format.number(amount, {
      style: "currency",
      currency: salary?.currency ?? "EUR",
      maximumFractionDigits: 0,
    });
  const day = (date: string) =>
    format.dateTime(new Date(`${date}T12:00:00Z`), { dateStyle: "medium" });
  const service = SERVICE[job.source];

  return (
    <li className="border-t border-rule py-5">
      <div className="max-w-prose break-words">
        <h3 className="text-lg font-semibold">{title}</h3>
        <p>{[employer, place].filter(Boolean).join(" · ")}</p>
        {salary && (
          <p>
            {salary.min === salary.max
              ? t("salaryOne", { amount: money(salary.min) })
              : t("salary", { min: money(salary.min), max: money(salary.max) })}
          </p>
        )}
        {postedOn && (
          <p className="text-sm text-ink-quiet">{t("posted", { date: day(postedOn) })}</p>
        )}
        {closesOn && (
          <p className="text-sm text-ink-quiet">{t("closes", { date: day(closesOn) })}</p>
        )}
        {extract && <p className="type-note mt-2">{extract}</p>}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-6">
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("readNamed", { title })}
          className={LINK}
        >
          {t("read")}
        </a>
        {step === "look" && (
          <Button aria-label={t("chooseNamed", { title })} onClick={() => setStep("add")}>
            {t("choose")}
          </Button>
        )}
        {/* Adzuna's terms ask for this on every ad, at least 116 by 23 pixels. */}
        {service && (
          <a
            href={new URL("/", link).href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 min-w-29 items-center text-ink-quiet underline underline-offset-4"
          >
            {t("by", { service })}
          </a>
        )}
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
        <p role="status" className="mt-2 flex items-center gap-2 font-semibold text-done">
          <Icon name="full" />
          {t("added")}
        </p>
      )}
    </li>
  );
}
