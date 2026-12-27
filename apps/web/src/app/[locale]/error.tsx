"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/Button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations("Error");
  return (
    <div role="alert" className="mx-auto max-w-[68rem]">
      <h1 className="type-title">{t("title")}</h1>
      <Button look="primary" onClick={reset} className="mt-5">
        {t("retry")}
      </Button>
    </div>
  );
}
