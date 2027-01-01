import type { Entry } from "@cv/protocol";

/** What names an entry: a job title, its employer and where that was, for example. */
export interface Heading {
  title: string;
  place?: string;
  location?: string;
  /** Whom a job was done for, if not the employer itself. */
  client?: string;
}

export function heading(
  title: string,
  place?: string,
  location?: string,
  client?: string,
): Heading {
  return {
    title,
    ...(place && { place }),
    ...(location && { location }),
    ...(client && { client }),
  };
}

/** The heading of an entry in the profile's own words. */
export function headingOf({ details }: Entry): Heading {
  switch (details.kind) {
    case "about":
      // Never printed. It only needs a name where every entry has one.
      return heading("About");
    case "job":
      return heading(details.title, details.employer, details.location, details.client);
    case "education":
      return heading(details.qualification, details.institution, details.location);
    case "certification":
      return heading(details.name, details.issuer);
    case "publication":
      return heading(details.name, details.venue);
    case "project":
    case "skill":
    case "language":
      return heading(details.name);
  }
}
