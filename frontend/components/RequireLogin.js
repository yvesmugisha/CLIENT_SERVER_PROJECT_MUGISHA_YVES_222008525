
"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { rememberAfterLogin } from "@/lib/afterLogin";

export default function RequireLogin({
  children,
  message = "Please sign in to continue.",
  returnTo = "/book",
}) {
  const { session, loading } = useAuth();
  const router = useRouter();
  const redirectStarted = useRef(false);

  useEffect(() => {
    if (loading || session || redirectStarted.current) return;

    redirectStarted.current = true;

    // Preserve the current page and its query parameters.
    const currentPath =
      window.location.pathname + window.location.search;

    rememberAfterLogin(currentPath || returnTo);

    router.replace("/login");
  }, [loading, session, returnTo, router]);

  if (loading || !session) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16" aria-busy="true">
        <div className="h-9 w-56 animate-pulse rounded bg-smoke" />
        <div className="mt-6 h-24 animate-pulse rounded-2xl bg-smoke" />
      </div>
    );
  }

  return children;
}
