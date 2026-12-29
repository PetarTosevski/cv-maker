import { CvError } from "../errors.ts";
import type { PostingSource } from "../posting-link.ts";
import { samplePosting } from "./target-reader.ts";

/** Finds the sample posting behind every link, except on a site named "unreadable". */
export class ScriptedPostingSource implements PostingSource {
  read(link: string): Promise<string> {
    if (link.startsWith("https://unreadable.")) {
      return Promise.reject(new CvError("LINK_NOT_READABLE"));
    }
    return Promise.resolve(samplePosting);
  }
}
