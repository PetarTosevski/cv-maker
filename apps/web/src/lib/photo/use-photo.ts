import { api } from "@cv/backend/api";
import { useQuery } from "convex/react";
import { useEffect, useMemo } from "react";

/** An address for the user's photo that works only in this page. Null without a photo. */
export function usePhotoUrl(): string | null {
  const jpeg = useQuery(api.photo.get, {});
  const url = useMemo(
    () => (jpeg ? URL.createObjectURL(new Blob([jpeg], { type: "image/jpeg" })) : null),
    [jpeg],
  );
  useEffect(() => {
    if (url === null) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);
  return url;
}
