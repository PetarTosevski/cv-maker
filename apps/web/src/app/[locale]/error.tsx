"use client";

import { useTranslations } from "next-intl";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations("Error");
  return (
    <div role="alert">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <button
        type="button"
        onClick={reset}
        className="mt-5 min-h-11 rounded bg-accent px-5 text-white"
      >
        {t("retry")}
      </button>
    </div>
  );
}
