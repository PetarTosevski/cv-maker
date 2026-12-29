import { parse, type HTMLElement } from "node-html-parser";
import { linkedInJob } from "./linkedin-posting.ts";

/** What a page says about itself for search engines (schema.org), as far as it is used here. */
interface JobPosting {
  title?: unknown;
  description?: unknown;
  hiringOrganization?: unknown;
}

const NOT_THE_POSTING = "script, style, noscript, template, svg, nav, header, footer, form, aside";

/**
 * The posting on a web page, as the text a person would copy from it. Pages
 * that describe their job for search engines are read from that description;
 * a LinkedIn job page gives its one job; otherwise the main part of the page is
 * taken. Empty when there is no text.
 */
export function postingOnPage(html: string): string {
  const page = parse(html);
  const described = describedJob(page);
  if (described !== null) return described;
  const job = linkedInJob(page);
  if (job !== null) return tidy(job.join("\n"));
  const main =
    page.querySelector("main") ?? page.querySelector("article") ?? page.querySelector("body");
  if (main === null) return "";
  for (const part of main.querySelectorAll(NOT_THE_POSTING)) part.remove();
  return tidy(main.structuredText);
}

function describedJob(page: HTMLElement): string | null {
  for (const script of page.querySelectorAll('script[type="application/ld+json"]')) {
    const job = jobIn(parsed(script.textContent));
    if (job === null || typeof job.description !== "string") continue;
    const employer = nameOf(job.hiringOrganization);
    const head = [job.title, employer].filter((part) => typeof part === "string" && part !== "");
    // The description is HTML, and often escaped once more.
    const text = tidy(parse(parse(job.description).textContent).structuredText);
    const body = text === "" ? tidy(parse(job.description).structuredText) : text;
    if (body !== "") return [...head, "", body].join("\n");
  }
  return null;
}

function parsed(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function jobIn(data: unknown): JobPosting | null {
  if (Array.isArray(data)) {
    for (const one of data) {
      const job = jobIn(one);
      if (job !== null) return job;
    }
    return null;
  }
  if (typeof data !== "object" || data === null) return null;
  const type: unknown = (data as Record<string, unknown>)["@type"];
  if (type === "JobPosting" || (Array.isArray(type) && type.includes("JobPosting"))) return data;
  return jobIn((data as Record<string, unknown>)["@graph"]);
}

function nameOf(organization: unknown): string {
  if (typeof organization === "string") return organization;
  if (typeof organization !== "object" || organization === null) return "";
  const name: unknown = (organization as Record<string, unknown>).name;
  return typeof name === "string" ? name : "";
}

function tidy(text: string): string {
  return text
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
