import { CvError, postingAddress, type PostingSource } from "@cv/core";
import { postingOnPage } from "./page-posting.ts";

const MAX_HOPS = 4;
const MAX_BYTES = 3_000_000;
const WAIT = 12_000;
/** What a browser says it is. Many job sites turn away anything that says otherwise. */
const BROWSER =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const HEADERS = {
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "accept-language": "en-US,en;q=0.9",
  "user-agent": BROWSER,
};

/**
 * Opens the page once, the way a browser would, and takes the posting from it.
 * Every address on the way is checked, so a link can't lead somewhere that
 * isn't allowed. Nothing about the user is sent.
 */
export class WebPostingSource implements PostingSource {
  readonly #fetch: typeof fetch;

  constructor(send: typeof fetch = fetch) {
    this.#fetch = send;
  }

  async read(link: string): Promise<string> {
    try {
      return postingOnPage(await this.#page(link));
    } catch (error) {
      if (error instanceof CvError) throw error;
      throw new CvError("LINK_NOT_READABLE", { cause: error });
    }
  }

  async #page(link: string): Promise<string> {
    // Checked here too, so no caller can open a page that isn't allowed.
    let address = postingAddress(link);
    for (let hop = 0; hop <= MAX_HOPS; hop++) {
      const response = await this.#fetch(address, {
        redirect: "manual",
        signal: AbortSignal.timeout(WAIT),
        headers: HEADERS,
      });
      const next = response.headers.get("location");
      if (response.status >= 300 && response.status < 400 && next !== null) {
        address = moved(new URL(next, address).href);
        continue;
      }
      const type = response.headers.get("content-type") ?? "";
      if (!response.ok || !type.includes("html")) throw new CvError("LINK_NOT_READABLE");
      return await start(response);
    }
    throw new CvError("LINK_NOT_READABLE");
  }
}

/** Where the page went. A site that sends the reader to its sign-in page has no posting to show. */
function moved(address: string): string {
  try {
    return postingAddress(address);
  } catch (error) {
    if (error instanceof CvError && error.code === "LINK_NOT_ALLOWED") {
      throw new CvError("LINK_NOT_READABLE");
    }
    throw error;
  }
}

/** The start of the page: a posting is never megabytes in. */
async function start(response: Response): Promise<string> {
  if (response.body === null) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
  }
  await reader.cancel();
  return new TextDecoder().decode(Buffer.concat(chunks));
}
