"use client";

import { api } from "@cv/backend/api";
import type { FoundJob, SearchPlace } from "@cv/protocol";
import { useAction } from "convex/react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { TextButton } from "@/components/TextButton";
import { useSave } from "@/lib/use-save";
import { FoundJobItem } from "./FoundJobItem";

/** The jobs found in one place, ten at a time. */
export function PlaceResults({ what, place }: { what: string; place: SearchPlace }) {
  const t = useTranslations("Find");
  const tCountry = useTranslations("Country");
  const tProblem = useTranslations("Problem");
  const id = useId();
  const search = useAction(api.jobSearch.run);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  const [found, setFound] = useState<{ total: number; jobs: FoundJob[]; page: number }>();
  const country = tCountry(place.country);
  const name = place.where === undefined ? country : t("inCity", { where: place.where, country });

  const load = (page: number) =>
    save(async () => {
      const { total, jobs } = await search({ search: { what, place, page } });
      setFound((before) => {
        // The service may move an ad to the next page between two requests.
        const all = new Map([...(before?.jobs ?? []), ...jobs].map((job) => [job.id, job]));
        return { total, jobs: [...all.values()], page };
      });
    });

  // The first page belongs to this place appearing, once, also when React mounts twice.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void load(1);
  });

  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="text-xl font-semibold">
        {t("in", { place: name })}
      </h2>
      {found && <p className="text-muted">{t("total", { total: found.total })}</p>}
      {found && found.jobs.length > 0 && (
        <ul className="mt-3">
          {found.jobs.map((job) => (
            <FoundJobItem key={job.id} job={job} country={place.country} />
          ))}
        </ul>
      )}
      {busy && (
        <p role="status" className="mt-3">
          {t("searching")}
        </p>
      )}
      <ErrorMessage text={error && tProblem(error)} />
      {found && !busy && found.jobs.length < found.total && found.page < 20 && (
        <TextButton
          aria-label={t("moreIn", { place: name })}
          onClick={() => void load(found.page + 1)}
        >
          {t("more")}
        </TextButton>
      )}
    </section>
  );
}
