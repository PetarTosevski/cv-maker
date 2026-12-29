import { MAX_POSTING } from "@cv/protocol";
import { CvError } from "./errors.ts";

/**
 * Gets a posting from the page it is on, as text. Fails with
 * `LINK_NOT_READABLE` when the page can't be opened.
 */
export interface PostingSource {
  read(link: string): Promise<string>;
}

/** Sites whose terms forbid reading their pages with a program. */
const NOT_ALLOWED = ["linkedin.com", "lnkd.in"];
/** A secure page, with no port and no sign-in in the address. */
const PAGE = /^https:\/\/([^\s/?#:@\\]+)([/?#]\S*)?$/i;
/** A name on the public web: not a number, and not a machine on a private network. */
const PUBLIC_HOST = /^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/;
/** Less than this is a page that shows its text only in a browser, or no posting at all. */
const SHORTEST = 200;

/** The address to open, or why it won't be opened. */
export function postingAddress(link: string): string {
  const address = link.trim();
  const host = PAGE.exec(address)?.[1]?.toLowerCase();
  if (host === undefined || !PUBLIC_HOST.test(host)) throw new CvError("LINK_INVALID");
  if (NOT_ALLOWED.some((site) => host === site || host.endsWith(`.${site}`))) {
    throw new CvError("LINK_NOT_ALLOWED");
  }
  return address;
}

/** What was found on a page, if it can be a posting. */
export function postingFromPage(text: string): string {
  const posting = text.trim();
  if (posting.length < SHORTEST || posting.length > MAX_POSTING) {
    throw new CvError("LINK_NOT_READABLE");
  }
  return posting;
}
