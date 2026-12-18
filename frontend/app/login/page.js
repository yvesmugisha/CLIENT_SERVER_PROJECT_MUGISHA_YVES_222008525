
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { takeAfterLogin } from "@/lib/afterLogin";

function friendlyError(message) {
  const m = (message || "").toLowerCase();

  if (m.includes("invalid login credentials"))
    return "That email and password don’t match. Check them and try again.";

  if (m.includes("email not confirmed"))
    return "Please confirm your email first. We sent you a link when you signed up.";

  if (m.includes("already registered"))
    return "This email already has an account. Try signing in.";

  if (m.includes("rate limit") || m.includes("too many"))
    return "Too many attempts. Please wait a few minutes and try again.";

  if (m.includes("password should be"))
    return "Choose a password with at least 6 characters.";

  if (m.includes("fetch") || m.includes("network"))
    return "Could not reach the login service. Check your connection and try again.";

  return message;
}

export default function LoginPage() {
  const router = useRouter();
  const { session, loading } = useAuth();

  const [mode, setMode] = useState("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Only handle an existing session on the initial page load.
  // Do not let the auth listener override redirects after login.
  const initialAuthChecked = useRef(false);

  useEffect(() => {
    if (loading || initialAuthChecked.current) return;

    initialAuthChecked.current = true;

    if (session) {
      router.replace(takeAfterLogin() || "/welcome");
    }
  }, [loading, session, router]);

  function switchMode(next) {
    setMode(next);
    setError("");
    setNotice("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setBusy(true);
    setError("");
    setNotice("");

    try {
      if (mode === "signin") {
        const { error: authError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (authError) {
          setError(friendlyError(authError.message));
        } else {
          router.replace(takeAfterLogin() || "/welcome");
        }
      }

      if (mode === "signup") {
        const { data, error: authError } =
          await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: { full_name: fullName.trim() },
              emailRedirectTo: `${window.location.origin}/welcome`,
            },
          });

        if (authError) {
          setError(friendlyError(authError.message));
        } else if (data.user && data.user.identities?.length === 0) {
          setError("This email already has an account. Try signing in.");
        } else if (data.session) {
          router.replace(takeAfterLogin() || "/welcome");
        } else {
          setNotice(
            `Account created. We sent a confirmation link to ${email}. Open it to finish, then sign in.`
          );
        }
      }

      if (mode === "forgot") {
        const { error: authError } =
          await supabase.auth.resetPasswordForEmail(
            email.trim(),
            {
              redirectTo: `${window.location.origin}/reset-password`,
            }
          );

        if (authError) {
          setError(friendlyError(authError.message));
        } else {
          setNotice(
            "If an account exists for that email, a reset link is on its way. Check your inbox and your spam folder."
          );
        }
      }
    } catch (err) {
      setError(
        friendlyError(err.message) ||
          "Something went wrong. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setBusy(true);

    try {
      const { error: authError } =
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            // Return to login after Google authentication.
            // The initial session check will restore the destination.
            redirectTo: `${window.location.origin}/login`,
          },
        });

      if (authError) {
        setError(friendlyError(authError.message));
        setBusy(false);
      }
    } catch (err) {
      setError(friendlyError(err.message));
      setBusy(false);
    }
  }

  const field =
    "w-full rounded-xl border border-ink/20 bg-white px-4 py-3 outline-none transition focus:border-ink focus:ring-2 focus:ring-gold";

  const titles = {
    signin: "Welcome back",
    signup: "Create your account",
    forgot: "Reset your password",
  };

  const subtitles = {
    signin: "Sign in to book and manage your appointments.",
    signup: "It takes less than a minute.",
    forgot:
      "Enter your email and we’ll send you a link to choose a new password.",
  };

  const submitLabels = {
    signin: "Sign in",
    signup: "Create account",
    forgot: "Send reset link",
  };

  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <h1 className="font-display text-4xl font-bold">
        {titles[mode]}
      </h1>

      <p className="mt-2 text-ink/70">
        {subtitles[mode]}
      </p>

      {mode !== "forgot" && (
        <>
          <button
            type="button"
            onClick={handleGoogle}
            disabled={busy}
            className="mt-8 w-full rounded-xl border border-ink/20 bg-white px-4 py-3 font-medium transition hover:bg-smoke disabled:opacity-60"
          >
            Continue with Google
          </button>

          <div className="my-6 flex items-center gap-3 text-sm text-ink/55">
            <span className="h-px flex-1 bg-ink/15" />
            or use your email
            <span className="h-px flex-1 bg-ink/15" />
          </div>
        </>
      )}

      <form
        onSubmit={handleSubmit}
        className={`space-y-4 ${mode === "forgot" ? "mt-8" : ""}`}
      >
        {mode === "signup" && (
          <input
            className={field}
            placeholder="Full name"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        )}

        <input
          className={field}
          type="email"
          placeholder="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        {mode !== "forgot" && (
          <div className="relative">
            <input
              className={`${field} pr-20`}
              type={showPassword ? "text" : "password"}
              placeholder="Password (at least 6 characters)"
              autoComplete={
                mode === "signin"
                  ? "current-password"
                  : "new-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-3 py-1 text-sm font-medium text-ink/70 transition hover:text-ink"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        )}

        {mode === "signin" && (
          <div className="text-right">
            <button
              type="button"
              onClick={() => switchMode("forgot")}
              className="text-sm font-medium text-ink/70 underline decoration-gold decoration-2 underline-offset-4 hover:text-ink"
            >
              Forgot password?
            </button>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {notice && (
          <p className="rounded-xl border-l-4 border-gold bg-smoke px-4 py-3 text-sm text-ink">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-gold px-4 py-3 font-medium text-ink transition hover:bg-gold-light disabled:opacity-60"
        >
          {busy ? "Please wait..." : submitLabels[mode]}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink/70">
        {mode === "signin" && (
          <>
            New here?{" "}
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className="font-medium text-ink underline decoration-gold decoration-2 underline-offset-4"
            >
              Create an account
            </button>
          </>
        )}

        {mode === "signup" && (
          <>
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className="font-medium text-ink underline decoration-gold decoration-2 underline-offset-4"
            >
              Sign in
            </button>
          </>
        )}

        {mode === "forgot" && (
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className="font-medium text-ink underline decoration-gold decoration-2 underline-offset-4"
          >
            Back to sign in
          </button>
        )}
      </p>
    </div>
  );
}
