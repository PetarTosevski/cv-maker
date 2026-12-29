import { CvError, postingAddress, type PostingSource } from "@cv/core";
import { postingOnPage } from "./page-posting.ts";

const MAX_HOPS = 4;
const MAX_BYTES = 3_000_000;
const WAIT = 12_000;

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
        headers: { accept: "text/html", "user-agent": "Mozilla/5.0 (compatible; page-reader)" },
      });
      const next = response.headers.get("location");
      if (response.status >= 300 && response.status < 400 && next !== null) {
        address = postingAddress(new URL(next, address).href);
        continue;
      }
      const type = response.headers.get("content-type") ?? "";
      if (!response.ok || !type.includes("html")) throw new CvError("LINK_NOT_READABLE");
      return await start(response);
    }
    throw new CvError("LINK_NOT_READABLE");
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
