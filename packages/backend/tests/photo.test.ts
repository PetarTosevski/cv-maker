import { expect, it } from "vitest";
import { api } from "../convex/_generated/api";
import { errorCode } from "./errors";
import { makeTest, signedInAs } from "./setup";

const jpeg = (size = 100) => {
  const bytes = new Uint8Array(size);
  bytes.set([0xff, 0xd8, 0xff]);
  return bytes.buffer;
};
const invalid = (e: unknown) => errorCode(e) === "PHOTO_INVALID";

it("keeps one photo, only for its owner", async () => {
  const t = makeTest();
  const { as: ana } = await signedInAs(t);
  const { as: bo } = await signedInAs(t);
  await ana.mutation(api.photo.save, { jpeg: jpeg(100) });
  await ana.mutation(api.photo.save, { jpeg: jpeg(200) });
  expect((await ana.query(api.photo.get, {}))?.byteLength).toBe(200);
  expect(await bo.query(api.photo.get, {})).toBeNull();
  await bo.mutation(api.photo.remove, {});
  expect(await ana.query(api.photo.get, {})).not.toBeNull();
  await ana.mutation(api.photo.remove, {});
  expect(await ana.query(api.photo.get, {})).toBeNull();
});

it("refuses what isn't a small JPEG", async () => {
  const { as } = await signedInAs(makeTest());
  await expect(as.mutation(api.photo.save, { jpeg: jpeg(400_000) })).rejects.toSatisfy(invalid);
  const svg = new TextEncoder().encode("<svg onload=alert(1)>").buffer;
  await expect(as.mutation(api.photo.save, { jpeg: svg })).rejects.toSatisfy(invalid);
});
