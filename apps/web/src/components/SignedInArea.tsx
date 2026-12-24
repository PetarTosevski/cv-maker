"use client";

import { useConvexAuth } from "convex/react";
import { ConvexError } from "convex/values";
import { useTranslations } from "next-intl";
import { Component, useEffect, type ReactNode } from "react";
import { useRouter } from "@/i18n/navigation";

/**
 * Wraps everything only a signed-in visitor sees. When the session ends (signed
 * out here or in another tab, or expired) it leads to the sign-in page.
 */
export function SignedInArea({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  if (isLoading) return <Loading />;
  if (!isAuthenticated) return <GoToSignIn />;
  return <SessionEndBoundary>{children}</SessionEndBoundary>;
}

function Loading() {
  const t = useTranslations("App");
  return <p role="status">{t("loading")}</p>;
}

function GoToSignIn() {
  const router = useRouter();
  const { isAuthenticated } = useConvexAuth();
  useEffect(() => {
    // Until the page knows the session is over, the sign-in page would send it back.
    if (!isAuthenticated) router.replace("/sign-in");
  }, [isAuthenticated, router]);
  return <Loading />;
}

/** A live query can be refused just before the page hears that the session ended. */
class SessionEndBoundary extends Component<{ children: ReactNode }, { ended: boolean }> {
  override state = { ended: false };

  static getDerivedStateFromError(error: unknown): { ended: boolean } {
    if (error instanceof ConvexError) {
      const data: unknown = error.data;
      if (typeof data === "object" && data !== null && "code" in data) {
        if (data.code === "NOT_SIGNED_IN") return { ended: true };
      }
    }
    // Anything else is a real problem for the page's own error screen.
    throw error;
  }

  override render() {
    return this.state.ended ? <GoToSignIn /> : this.props.children;
  }
}
