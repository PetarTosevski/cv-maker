import { expect, it } from "vitest";
import { isSameName } from "./same-name.ts";

it("knows a name in the other alphabet", () => {
  expect(isSameName("Elena Markova", "Елена Маркова")).toBe(true);
  expect(isSameName("Ѓорѓи Џамбазов", "Gjorgji Dzambazov")).toBe(true);
  expect(isSameName("Šaban Žito", "Шабан Жито")).toBe(true);
  expect(isSameName("Ана-Марија Чочова", "Ana-Marija Chochova")).toBe(true);
  expect(isSameName("Yana Wolf", "Јана Волф")).toBe(true);
});

it("refuses anything that is not the name", () => {
  expect(isSameName("Elena Markova", "Маркетинг специјалист")).toBe(false);
  expect(isSameName("Elena Markova", "Елена")).toBe(false);
  expect(isSameName("Elena Markova", "Елена Петрова Маркова")).toBe(false);
  expect(isSameName("Elena Markova", "")).toBe(false);
});
