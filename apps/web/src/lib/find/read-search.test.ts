import { expect, it } from "vitest";
import { readSearch } from "./read-search";

function form(what: string, places: [string, string][]): FormData {
  const data = new FormData();
  data.set("what", what);
  for (const [country, where] of places) {
    data.append("country", country);
    data.append("where", where);
  }
  return data;
}

it("reads several places, each once", () => {
  const places: [string, string][] = [
    ["GB", " London "],
    ["AT", ""],
    ["GB", "london"],
  ];
  expect(readSearch(form(" Cook ", places))).toEqual({
    what: "Cook",
    places: [{ country: "GB", where: "london" }, { country: "AT" }],
  });
});

it("needs a position", () => {
  expect(readSearch(form("  ", [["GB", ""]]))).toBeNull();
});
