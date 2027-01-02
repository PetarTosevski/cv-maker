"use client";

import { api } from "@cv/backend/api";
import type { FoundJob, SearchPlace } from "@cv/protocol";
import { useAction } from "convex/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { ErrorMessage } from "@/components/ErrorMessage";
import { LINK } from "@/components/TextButton";
import { otherSites } from "@/lib/find/other-sites";
import { useSave } from "@/lib/use-save";
import { FoundJobItem } from "./FoundJobItem";

/** The jobs found in one place, ten at a time. */
export function PlaceResults({ what, place }: { what: string; place: SearchPlace }) {
  const t = useTranslations("Find");
  const tCountry = useTranslations("Country");
  const tProblem = useTranslations("Problem");
  const locale = useLocale();
  const id = useId();
  const search = useAction(api.jobSearch.run);
  const { busy, error, save } = useSave(() => undefined, { reuse: true });
  const [found, setFound] = useState<{
    total: number | null;
    more: boolean;
    jobs: FoundJob[];
    page: number;
  }>();
  const country = tCountry(place.country);
  const name = place.where === undefined ? country : t("inCity", { where: place.where, country });

  const sites = otherSites(what, place.country, locale);

  const load = (page: number) =>
    save(async () => {
      const { total, more, jobs } = await search({ search: { what, place, page } });
      setFound((before) => {
        // The service may move an ad to the next page between two requests.
        const all = new Map([...(before?.jobs ?? []), ...jobs].map((job) => [job.id, job]));
        return { total, more, jobs: [...all.values()], page };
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
    <section aria-labelledby={id} className="mt-10 max-w-[45rem]">
      <h2 id={id} className="type-heading">
        {t("in", { place: name })}
      </h2>
      {found && (
        <p className="text-ink-quiet">
          {found.total === null
            ? t("atLeast", { count: found.jobs.length })
            : t("total", { total: found.total })}
        </p>
      )}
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
      {found && !busy && found.more && found.page < 20 && (
        <Button aria-label={t("moreIn", { place: name })} onClick={() => void load(found.page + 1)}>
          {t("more")}
        </Button>
      )}
      {!busy && sites.length > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-x-6">
          {sites.map(({ name: site, href }) => (
            <a key={site} href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
              {t("lookOn", { site })}
            </a>
          ))}
        </p>
      )}
    </section>
  );
}
