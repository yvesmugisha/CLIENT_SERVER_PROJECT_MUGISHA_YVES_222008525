"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";

// The reset link in the email brings people here, already signed in
// for this one purpose.
export default function ResetPasswordPage() {
  const router = useRouter();
  const { session, loading } = useAuth();
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (password !== again) {
      setError("The two passwords don’t match.");
      return;
    }
    setBusy(true);
    const { error: authError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (authError) setError(authError.message);
    else setDone(true);
  }

  const field =
    "w-full rounded-xl border border-ink/20 bg-white px-4 py-3 outline-none transition focus:border-ink focus:ring-2 focus:ring-gold";

  if (loading) {
    return (
      <div className="mx-auto max-w-md px-5 py-16" aria-busy="true">
        <div className="h-9 w-64 animate-pulse rounded bg-smoke" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-md px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-bold">
          This link has expired
        </h1>
        <p className="mt-3 text-ink/70">
          Reset links work once and for a short time. Request a new one from
          the sign in page.
        </p>
        <Link
          href="/login"
          className="mt-8 inline-block rounded-full bg-gold px-7 py-3 font-medium text-ink transition hover:bg-gold-light"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="mx-auto max-w-md px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-bold">Password updated</h1>
        <p className="mt-3 text-ink/70">You are signed in with your new password.</p>
        <button
          onClick={() => router.push("/welcome")}
          className="mt-8 rounded-full bg-gold px-7 py-3 font-medium text-ink transition hover:bg-gold-light"
        >
          Continue
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <h1 className="font-display text-4xl font-bold">Choose a new password</h1>
      <p className="mt-2 text-ink/70">At least 6 characters.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <input
          className={field}
          type="password"
          placeholder="New password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />
        <input
          className={field}
          type="password"
          placeholder="Repeat the new password"
          autoComplete="new-password"
          value={again}
          onChange={(e) => setAgain(e.target.value)}
          minLength={6}
          required
        />
        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-gold px-4 py-3 font-medium text-ink transition hover:bg-gold-light disabled:opacity-60"
        >
          {busy ? "Please wait..." : "Save new password"}
        </button>
      </form>
    </div>
  );
}
