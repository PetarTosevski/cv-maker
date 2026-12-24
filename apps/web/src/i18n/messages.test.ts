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
