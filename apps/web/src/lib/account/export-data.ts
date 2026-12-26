import { api } from "@cv/backend/api";
import type { ConvexReactClient } from "convex/react";

/** Everything the app keeps about the signed-in user, as one readable file. */
export async function exportData(convex: ConvexReactClient): Promise<Blob> {
  const { photo, ...profile } = await convex.query(api.account.exportProfile, {});
  const cvs: unknown[] = [];
  let cursor: string | null = null;
  for (;;) {
    const page: { cvs: unknown[]; cursor: string; isDone: boolean } = await convex.query(
      api.account.exportCvs,
      { cursor },
    );
    cvs.push(...page.cvs);
    if (page.isDone) break;
    cursor = page.cursor;
  }
  const data = {
    exportedAt: new Date().toISOString(),
    ...profile,
    cvs,
    photoJpegBase64: photo === null ? null : toBase64(photo),
  };
  return new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
}

function toBase64(bytes: ArrayBuffer): string {
  let text = "";
  for (const byte of new Uint8Array(bytes)) text += String.fromCharCode(byte);
  return btoa(text);
}
