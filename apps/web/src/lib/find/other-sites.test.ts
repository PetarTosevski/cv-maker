import { TargetCountry } from "@cv/protocol";
import { expect, it } from "vitest";
import { otherSites } from "./other-sites";

it("opens EURES with the search filled in, under its own name for the country", () => {
  const [eures] = otherSites("cook & baker", "GR", "mk");
  const query = new URL(eures?.href ?? "").searchParams;
  expect(query.get("locationCodes")).toBe("el");
  expect(query.get("keywordsEverywhere")).toBe("cook & baker");
  expect(query.get("lang")).toBe("en");
});

it("has somewhere to look in every country but the United Kingdom, which Adzuna covers", () => {
  const without = TargetCountry.options.filter((c) => otherSites("cook", c, "en").length === 0);
  expect(without).toEqual(["GB"]);
});
