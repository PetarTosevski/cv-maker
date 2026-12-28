/** What a link in the contact line is called: the site's own name where readers know it. */
const SITES: readonly { host: string; name: string }[] = [
  { host: "linkedin.com", name: "LinkedIn" },
  { host: "github.com", name: "GitHub" },
  { host: "gitlab.com", name: "GitLab" },
  { host: "behance.net", name: "Behance" },
  { host: "orcid.org", name: "ORCID" },
];

export function linkLabel(link: string, fallback: string): string {
  const host = /^https?:\/\/([^/:?#]+)/i.exec(link)?.[1]?.toLowerCase() ?? "";
  return (
    SITES.find((site) => host === site.host || host.endsWith(`.${site.host}`))?.name ?? fallback
  );
}

/** A link as people write it on paper: without the protocol or a trailing slash. */
export function shortLink(link: string): string {
  return link.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
}
