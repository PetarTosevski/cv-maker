import { createTranslator } from "next-intl";
import { expect, it } from "vitest";
import en from "../../messages/en.json";
import mk from "../../messages/mk.json";

/** Every message as [path, text]. */
function entries(value: object, prefix = ""): [string, string][] {
  return Object.entries(value).flatMap(([key, child]: [string, unknown]) =>
    typeof child === "object" && child !== null
      ? entries(child, `${prefix}${key}.`)
      : [[`${prefix}${key}`, String(child)] as [string, string]],
  );
}

it("English and Macedonian have exactly the same messages", () => {
  const keys = (messages: object) =>
    entries(messages)
      .map(([key]) => key)
      .sort();
  expect(keys(mk)).toEqual(keys(en));
});

it("no message is empty", () => {
  expect([...entries(en), ...entries(mk)].filter(([, text]) => text.trim() === "")).toEqual([]);
});

/** The names of the values a message needs, like `count` in `{count, plural, …}`. */
function valuesOf(text: string): string[] {
  return [...new Set([...text.matchAll(/\{(\w+)[,}]/g)].map(([, name]) => name ?? ""))].sort();
}

it("English and Macedonian messages use the same values", () => {
  const macedonian = new Map(entries(mk));
  for (const [key, text] of entries(en)) {
    expect(valuesOf(macedonian.get(key) ?? ""), key).toEqual(valuesOf(text));
  }
});

it.each([
  ["en", en],
  ["mk", mk],
] as const)("every message can be shown (%s)", (locale, messages) => {
  const translate = createTranslator({
    locale,
    messages,
    onError: (error) => {
      throw error;
    },
  }) as unknown as (key: string, values: Record<string, number>) => string;
  for (const [key, text] of entries(messages)) {
    for (const count of [0, 1, 2, 21]) {
      const values = Object.fromEntries(valuesOf(text).map((name) => [name, count]));
      expect(translate(key, values), key).not.toMatch(/[{}]/);
    }
  }
});

it("Macedonian shows the number for 21, which has the same plural form as 1", () => {
  const t = createTranslator({ locale: "mk", messages: mk, namespace: "Cv" });
  expect(t("settleFirst", { count: 1 })).toContain("Решете 1 ред за");
  expect(t("settleFirst", { count: 21 })).toContain("Решете 21 ред за");
});
