"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Search } from "@/lib/find/read-search";
import { PlaceResults } from "./PlaceResults";
import { SearchForm } from "./SearchForm";

export function FindJobs() {
  const t = useTranslations("Find");
  const [search, setSearch] = useState<Search & { number: number }>();
  return (
    <>
      <p className="max-w-prose">{t("intro")}</p>
      <p className="mt-2 max-w-prose text-sm text-muted">{t("notCovered")}</p>
      <SearchForm
        onSearch={(next) => setSearch((before) => ({ ...next, number: (before?.number ?? 0) + 1 }))}
      />
      {search?.places.map((place) => (
        <PlaceResults
          // A new search starts each place anew.
          key={`${search.number} ${place.country} ${place.where ?? ""}`}
          what={search.what}
          place={place}
        />
      ))}
    </>
  );
}
