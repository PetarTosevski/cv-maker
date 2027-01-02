import { expect, it } from "vitest";
import { foundBy } from "./found-by";

it("names the site an ad from TheirStack is on", () => {
  const link = "https://www.linkedin.com/jobs/view/1";
  expect(foundBy({ source: "theirstack", link })).toEqual({
    service: "TheirStack (linkedin.com)",
    href: "https://theirstack.com/",
  });
});

it("leads to the service's own site for the country", () => {
  const link = "https://www.adzuna.co.uk/jobs/land/ad/1?se=x";
  expect(foundBy({ source: "adzuna", link })).toEqual({
    service: "Adzuna",
    href: "https://www.adzuna.co.uk/",
  });
});
