/** Job sites to look on by hand, for what our search doesn't reach. */
import type { TargetCountry } from "@cv/protocol";

export interface JobSite {
  name: string;
  href: string;
}

/** EURES, the job search of the European Union, calls Greece "el". It has no United Kingdom, Serbia or Macedonia. */
const NOT_ON_EURES: readonly TargetCountry[] = ["GB", "MK", "RS"];

/** One large local site each (all opened on 2027-01-02), where Adzuna has no jobs. */
const LOCAL: Partial<Record<TargetCountry, JobSite>> = {
  CZ: { name: "Jobs.cz", href: "https://www.jobs.cz/" },
  DK: { name: "Jobindex", href: "https://www.jobindex.dk/" },
  HR: { name: "MojPosao", href: "https://mojposao.hr/" },
  IS: { name: "Alfreð", href: "https://alfred.is/" },
  MK: { name: "Vrabotuvanje", href: "https://www.vrabotuvanje.com.mk/" },
  NO: { name: "FINN", href: "https://www.finn.no/job" },
  PT: { name: "Net-Empregos", href: "https://www.net-empregos.com/" },
  RS: { name: "Infostud", href: "https://poslovi.infostud.com/" },
  SE: { name: "Platsbanken", href: "https://arbetsformedlingen.se/platsbanken/" },
};

/** EURES opens with the search filled in. It offers no way for another app to show its jobs. */
export function otherSites(what: string, country: TargetCountry, language: string): JobSite[] {
  const sites: JobSite[] = [];
  const local = LOCAL[country];
  if (local) sites.push(local);
  if (!NOT_ON_EURES.includes(country)) {
    const query = new URLSearchParams({
      page: "1",
      resultsPerPage: "10",
      orderBy: "BEST_MATCH",
      locationCodes: country === "GR" ? "el" : country.toLowerCase(),
      keywordsEverywhere: what,
      // EURES has no Macedonian.
      lang: language === "mk" ? "en" : language,
    });
    sites.push({
      name: "EURES",
      href: `https://europa.eu/eures/portal/jv-se/search?${query}`,
    });
  }
  return sites;
}
