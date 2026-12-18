"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { ErrorBox } from "@/components/States";
import { takeAfterLogin } from "@/lib/afterLogin";

// Everyone lands here after signing in (email or Google).
// Customers go where they were heading, stylists go to their schedule.
export default function WelcomePage() {
  const router = useRouter();
  const { session, loading, profile, profileError, reloadProfile } = useAuth();
  const done = useRef(false);

  useEffect(() => {
    if (done.current || loading) return;

    if (!session) {
      const timer = setTimeout(() => {
        if (!done.current) {
          done.current = true;
          router.replace("/login");
        }
      }, 2000);
      return () => clearTimeout(timer);
    }

    if (!profile) return;
    done.current = true;
    const next = takeAfterLogin();
    router.replace(profile.role === "stylist" ? "/stylist" : next || "/");
  }, [loading, session, profile, router]);

  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      {profileError ? (
        <ErrorBox
          title="We couldn’t finish signing you in."
          message={profileError}
          onRetry={reloadProfile}
        />
      ) : (
        <div aria-busy="true">
          <h1 className="font-display text-3xl font-bold">Signing you in</h1>
          <p className="mt-3 text-ink/70">One moment...</p>
        </div>
      )}
    </div>
  );
}
