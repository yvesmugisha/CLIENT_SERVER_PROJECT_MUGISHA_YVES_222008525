"use client";

import Link from "next/link";
import RequireLogin from "@/components/RequireLogin";
import { useAuth } from "@/components/AuthProvider";
import { ErrorBox } from "@/components/States";

// Shows its children only to signed-in people with the given role.
export default function RequireRole({
  role,
  returnTo,
  signInMessage,
  wrongRoleTitle,
  wrongRoleMessage,
  children,
}) {
  return (
    <RequireLogin returnTo={returnTo} message={signInMessage}>
      <RoleCheck
        role={role}
        wrongRoleTitle={wrongRoleTitle}
        wrongRoleMessage={wrongRoleMessage}
      >
        {children}
      </RoleCheck>
    </RequireLogin>
  );
}

function RoleCheck({ role, wrongRoleTitle, wrongRoleMessage, children }) {
  const { profile, profileLoading, profileError, reloadProfile } = useAuth();

  if (profileError) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16">
        <ErrorBox
          title="We couldn’t load your account."
          message={profileError}
          onRetry={reloadProfile}
        />
      </div>
    );
  }

  if (profileLoading || !profile) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16" aria-busy="true">
        <div className="h-9 w-56 animate-pulse rounded bg-smoke" />
        <div className="mt-6 h-24 animate-pulse rounded-2xl bg-smoke" />
      </div>
    );
  }

  if (profile.role !== role) {
    return (
      <div className="mx-auto max-w-md px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-bold">{wrongRoleTitle}</h1>
        <p className="mt-3 text-ink/70">{wrongRoleMessage}</p>
        <Link
          href="/"
          className="mt-8 inline-block rounded-full bg-gold px-7 py-3 font-medium text-ink transition hover:bg-gold-light"
        >
          Go to the home page
        </Link>
      </div>
    );
  }

  return children;
}
