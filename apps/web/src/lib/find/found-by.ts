/** Who found a job, to stand beside it. */
import type { FoundJob } from "@cv/protocol";

/** TheirStack finds ads on many sites, so the site is named too. The others link to ads of their own. */
export function foundBy({ source, link }: Pick<FoundJob, "source" | "link">): {
  service: string;
  href: string;
} {
  const home = new URL("/", link);
  switch (source) {
    case "adzuna":
      return { service: "Adzuna", href: home.href };
    case "jooble":
      return { service: "Jooble", href: home.href };
    case "kariera":
      return { service: "kariera.mk", href: home.href };
    case "theirstack":
      return {
        service: `TheirStack (${home.hostname.replace(/^www\./, "")})`,
        href: "https://theirstack.com/",
      };
  }
}
