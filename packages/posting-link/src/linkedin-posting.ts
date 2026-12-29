import type { HTMLElement } from "node-html-parser";

/**
 * The one job on a LinkedIn job page: its title, employer, place and text, in
 * that order, as blocks of text. The other jobs the page lists under it are
 * never taken. Null when the page isn't such a page.
 */
export function linkedInJob(page: HTMLElement): string[] | null {
  const body = page.querySelector(".description__text");
  if (body === null) return null;
  for (const control of body.querySelectorAll("button")) control.remove();
  const head = [".top-card-layout__title", ".topcard__org-name-link", ".topcard__flavor--bullet"]
    .map((part) => page.querySelector(part)?.structuredText ?? "")
    .filter((text) => text.trim() !== "");
  const facts = page.querySelector(".description__job-criteria-list")?.structuredText ?? "";
  return [...head, "", body.structuredText, "", facts];
}
