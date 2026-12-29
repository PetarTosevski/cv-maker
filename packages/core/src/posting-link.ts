import { MAX_POSTING } from "@cv/protocol";
import { CvError } from "./errors.ts";

/**
 * Gets a posting from the page it is on, as text. Fails with
 * `LINK_NOT_READABLE` when the page can't be opened.
 */
export interface PostingSource {
  read(link: string): Promise<string>;
}

/** LinkedIn: only the page of one job is opened, and only when the user gives its link. */
const LINKEDIN = ["linkedin.com", "lnkd.in"];
const LINKEDIN_JOB = /^\/jobs\/view\/(?:[^/?#]*-)?\d+(?=[/?#]|$)/;
const LINKEDIN_SHOWN_JOB = /^\/jobs\/[^?#]*\?(?:[^#]*&)?currentJobId=(\d+)(?=[&#]|$)/;
/** A secure page, with no port and no sign-in in the address. */
const PAGE = /^https:\/\/([^\s/?#:@\\]+)([/?#]\S*)?$/i;
/** A name on the public web: not a number, and not a machine on a private network. */
const PUBLIC_HOST = /^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/;
/** Less than this is a page that shows its text only in a browser, or no posting at all. */
const SHORTEST = 200;

/** The address to open, or why it won't be opened. */
export function postingAddress(link: string): string {
  const address = link.trim();
  const [, name, rest = ""] = PAGE.exec(address) ?? [];
  const host = name?.toLowerCase();
  if (host === undefined || !PUBLIC_HOST.test(host)) throw new CvError("LINK_INVALID");
  if (LINKEDIN.some((site) => host === site || host.endsWith(`.${site}`))) {
    return linkedInJob(host, rest);
  }
  return address;
}

/**
 * The page of the one job a LinkedIn link is about. What the link says about
 * the person who copied it (how they found the job) is left out. Any other
 * LinkedIn page, such as a search or a profile, is never opened.
 */
function linkedInJob(host: string, rest: string): string {
  const job = LINKEDIN_JOB.exec(rest)?.[0];
  if (job !== undefined) return `https://${host}${job}`;
  const shown = LINKEDIN_SHOWN_JOB.exec(rest)?.[1];
  if (shown !== undefined) return `https://${host}/jobs/view/${shown}`;
  throw new CvError("LINK_NOT_ALLOWED");
}

/** What was found on a page, if it can be a posting. */
export function postingFromPage(text: string): string {
  const posting = text.trim();
  if (posting.length < SHORTEST || posting.length > MAX_POSTING) {
    throw new CvError("LINK_NOT_READABLE");
  }
  return posting;
}
