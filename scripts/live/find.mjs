// Searches for jobs with the real services and shows the first results.
// Free, but it counts towards the services' limits, so nothing runs it by itself:
//
//   pnpm dev   (in another terminal)
//   pnpm test:live:find
import console from "node:console";
import { api, signIn } from "./sign-in.mjs";

const SEARCHES = [
  { what: "marketing manager", place: { country: "GB", where: "Manchester" } },
  { what: "менаџер", place: { country: "MK", where: "Skopje" } },
  { what: "Koch", place: { country: "AT" } },
  { what: "software engineer", place: { country: "DE", where: "Berlin" } },
];

const client = await signIn();
for (const search of SEARCHES) {
  const { what, place } = search;
  const { total, jobs } = await client.action(api.jobSearch.run, {
    search: { ...search, page: 1 },
  });
  console.log(`\n=== ${what} in ${place.where ?? place.country}: ${total}`);
  for (const { title, employer, place: where, salary, postedOn } of jobs.slice(0, 4)) {
    const pay = salary ? `${salary.min}-${salary.max} ${salary.currency}` : "no stated salary";
    console.log(`  ${title} | ${employer} | ${where} | ${pay} | ${postedOn}`);
  }
}
