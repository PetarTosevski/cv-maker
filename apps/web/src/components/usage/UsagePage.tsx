"use client";

import { api } from "@cv/backend/api";
import { useQuery } from "convex/react";
import { useFormatter, useTranslations } from "next-intl";
import { Message } from "@/components/Message";

/** What the AI calls of the last thirty days used and roughly cost. Only the owner sees it. */
export function UsagePage() {
  const t = useTranslations("Usage");
  const tApp = useTranslations("App");
  const format = useFormatter();
  const rows = useQuery(api.usage.recent, {});
  if (rows === undefined) return <p role="status">{tApp("loading")}</p>;
  if (rows === null) return <Message kind="note">{t("notYours")}</Message>;
  if (rows.length === 0) return <Message kind="note">{t("empty")}</Message>;

  const money = (amount: number | null) =>
    amount === null
      ? t("unknown")
      : format.number(amount, { style: "currency", currency: "USD", minimumFractionDigits: 2 });
  const day = (date: string) =>
    format.dateTime(new Date(`${date}T12:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });
  const calls = rows.reduce((sum, row) => sum + row.calls, 0);
  const cost = rows.reduce((sum, row) => sum + (row.cost ?? 0), 0);
  const cell = "border-b border-rule-soft px-3 py-2";
  const number = `${cell} text-right tabular-nums`;

  return (
    <>
      <p className="max-w-prose text-lg">
        {t("total", { calls, cost: money(cost) })}
        {rows.some((row) => row.cost === null) && ` ${t("someUnknown")}`}
      </p>
      <p className="mt-2 max-w-prose text-ink-quiet">{t("estimate")}</p>
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[40rem] border-collapse bg-paper text-left">
          <caption className="sr-only">{t("caption")}</caption>
          <thead>
            <tr>
              <th scope="col" className={cell}>
                {t("day")}
              </th>
              <th scope="col" className={cell}>
                {t("kind")}
              </th>
              <th scope="col" className={cell}>
                {t("model")}
              </th>
              <th scope="col" className={number}>
                {t("calls")}
              </th>
              <th scope="col" className={number}>
                {t("input")}
              </th>
              <th scope="col" className={number}>
                {t("output")}
              </th>
              <th scope="col" className={number}>
                {t("cost")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.day} ${row.task} ${row.model}`}>
                <th scope="row" className={`${cell} font-normal whitespace-nowrap`}>
                  {day(row.day)}
                </th>
                <td className={cell}>{t(`task.${row.task}`)}</td>
                <td className={cell}>{row.model}</td>
                <td className={number}>{format.number(row.calls)}</td>
                <td className={number}>{format.number(row.input)}</td>
                <td className={number}>{format.number(row.output)}</td>
                <td className={number}>{money(row.cost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
