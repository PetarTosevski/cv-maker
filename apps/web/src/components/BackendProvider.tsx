"use client";

import { ConvexAuthNextjsProvider } from "@convex-dev/auth/nextjs";
import { ConvexReactClient } from "convex/react";
import type { ReactNode } from "react";
import { convexUrl } from "@/lib/env";

const client = new ConvexReactClient(convexUrl());

/** Live data from the backend, as the signed-in account. */
export function BackendProvider({ children }: { children: ReactNode }) {
  return <ConvexAuthNextjsProvider client={client}>{children}</ConvexAuthNextjsProvider>;
}
