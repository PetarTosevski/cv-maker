import { describe, expect, it } from "vitest";
import { CvLanguage, TargetCountry } from "./index.ts";

describe("target settings", () => {
  it("accepts the wave 1 languages and countries", () => {
    expect(CvLanguage.options).toEqual(["en", "mk"]);
    expect(TargetCountry.options).toEqual(["MK", "GB"]);
  });

  it("refuses codes that are not supported", () => {
    expect(CvLanguage.safeParse("de").success).toBe(false);
    // The ISO code for the United Kingdom is GB.
    expect(TargetCountry.safeParse("UK").success).toBe(false);
  });
});
