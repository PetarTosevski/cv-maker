/** The backend's address. Next.js inlines it, so it has to be read by its full name. */
export function convexUrl(): string {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) throw new Error("NEXT_PUBLIC_CONVEX_URL is not set. Run `pnpm backend:setup`.");
  return url;
}
