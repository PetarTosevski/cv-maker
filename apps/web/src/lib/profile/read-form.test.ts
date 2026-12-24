import { expect, it } from "vitest";
import { readContactForm, readEntryForm } from "./read-form";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}

it("reads a job, dropping empty fields, bullets and blank lines", () => {
  const result = readEntryForm(
    "job",
    form({
      title: " Developer ",
      employer: "Acme",
      location: "",
      start: "3/2021",
      statements: "• Built the shop\n\n- Cut costs by 5-10%\n",
    }),
  );
  expect(result).toEqual({
    ok: true,
    value: {
      details: { kind: "job", title: "Developer", employer: "Acme", start: "2021-03" },
      statements: ["Built the shop", "Cut costs by 5-10%"],
    },
  });
});

it("something still going on has no end", () => {
  const values = { title: "Dev", employer: "Acme", start: "2021", end: "2019", current: "on" };
  const result = readEntryForm("job", form(values));
  expect(result.ok && result.value.details).toEqual({
    kind: "job",
    title: "Dev",
    employer: "Acme",
    start: "2021",
    current: true,
  });
});

it("says what is wrong with each field", () => {
  expect(readEntryForm("job", form({ employer: "Acme", start: "spring" }))).toEqual({
    ok: false,
    problems: { title: "REQUIRED", start: "DATE_INVALID" },
  });
  expect(readContactForm(form({ fullName: "Ana", link: "ana.mk" }))).toEqual({
    ok: false,
    problems: { link: "LINK_INVALID" },
  });
});
