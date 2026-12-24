import { expect, it } from "vitest";
import { readDate, writeDate } from "./date-text";

it("reads the usual ways to write a month", () => {
  for (const text of ["03/2021", "3/2021", "3.2021", " 03 - 2021 ", "2021-03"]) {
    expect(readDate(text)).toBe("2021-03");
  }
  expect(readDate("2021")).toBe("2021");
});

it("leaves anything else for the schema to refuse", () => {
  expect(readDate("spring 2021")).toBe("spring 2021");
});

it("shows what it reads", () => {
  expect(writeDate("2021-03")).toBe("03/2021");
  expect(writeDate("2021")).toBe("2021");
});
