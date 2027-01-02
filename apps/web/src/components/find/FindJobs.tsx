"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Annotated, Note } from "@/components/Annotated";
import type { Search } from "@/lib/find/read-search";
import { AddFromElsewhere } from "./AddFromElsewhere";
import { PlaceResults } from "./PlaceResults";
import { SearchForm } from "./SearchForm";

export function FindJobs() {
  const t = useTranslations("Find");
  const [search, setSearch] = useState<Search & { number: number }>();
  return (
    <>
      <p className="max-w-prose text-lg">{t("intro")}</p>
      <Annotated note={<Note>{t("notCovered")}</Note>}>
        <SearchForm
          onSearch={(next) =>
            setSearch((before) => ({ ...next, number: (before?.number ?? 0) + 1 }))
          }
        />
      </Annotated>
      {search?.places.map((place) => (
        <PlaceResults
          // A new search starts each place anew.
          key={`${search.number} ${place.country} ${place.where ?? ""}`}
          what={search.what}
          place={place}
        />
      ))}
      {search && <AddFromElsewhere key={search.number} country={search.places[0]?.country} />}
    </>
  );
}
