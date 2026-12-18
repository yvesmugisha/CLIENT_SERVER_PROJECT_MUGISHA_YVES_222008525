"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { supabase } from "@/lib/supabase";
import { api } from "@/lib/api";

const AuthContext = createContext({
  session: null,
  loading: true,
  profile: null,
  profileLoading: false,
  profileError: "",
  reloadProfile: () => {},
});

// Keeps track of who is signed in (session) and whether they are a
// customer or a stylist (profile, loaded from the Django API).
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState({ userId: null, attempt: 0 });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => setSession(newSession)
    );
    return () => listener.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    api("/me/", { auth: true })
      .then((profile) => {
        if (!cancelled)
          setResult({ userId, attempt, profile, error: "" });
      })
      .catch((err) => {
        if (!cancelled)
          setResult({ userId, attempt, profile: null, error: err.message });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, attempt]);

  const reloadProfile = useCallback(() => setAttempt((n) => n + 1), []);

  const current =
    Boolean(userId) && result.userId === userId && result.attempt === attempt;
  const profile = current ? result.profile : null;
  const profileError = current ? result.error : "";
  const profileLoading = Boolean(userId) && !current;

  return (
    <AuthContext.Provider
      value={{
        session,
        loading,
        profile,
        profileLoading,
        profileError,
        reloadProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
