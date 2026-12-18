
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

// Loads an endpoint and reports its state: idle, loading, ready or error.
// Pass auth: true to send the login token.
// Pass enabled: false to wait.
// Pass refreshInterval to refresh automatically (milliseconds).
export function useApiData(
  path,
  {
    auth = false,
    enabled = true,
    refreshInterval = 0,
  } = {}
) {
  const [result, setResult] = useState({ key: null });
  const [attempt, setAttempt] = useState(0);

  const key = `${path}|${attempt}`;

  useEffect(() => {
    if (!enabled || !path) return;

    let cancelled = false;

    api(path, { auth })
      .then((data) => {
        if (!cancelled) {
          setResult({
            key,
            status: "ready",
            data,
            error: "",
            errorStatus: 0,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setResult({
            key,
            status: "error",
            data: null,
            error: err.message,
            errorStatus: err.status ?? 0,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [key, path, auth, enabled]);

  const reload = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  // Automatically refresh when an interval is configured.
  useEffect(() => {
    if (
      !enabled ||
      !path ||
      !refreshInterval ||
      refreshInterval <= 0
    ) {
      return;
    }

    const timer = setInterval(reload, refreshInterval);

    return () => clearInterval(timer);
  }, [enabled, path, refreshInterval, reload]);

  if (!enabled || !path) {
    return {
      status: "idle",
      data: null,
      error: "",
      errorStatus: 0,
      reload,
    };
  }

  if (result.key !== key) {
    return {
      status: "loading",
      data: null,
      error: "",
      errorStatus: 0,
      reload,
    };
  }

  return {
    status: result.status,
    data: result.data,
    error: result.error,
    errorStatus: result.errorStatus,
    reload,
  };
}
