// Remembers where to go after signing in, and the booking choices made
// before signing in. Stored for this browser tab only.

const PATH_KEY = "after-login";
const DRAFT_KEY = "booking-draft";

export function rememberAfterLogin(path) {
  try {
    sessionStorage.setItem(PATH_KEY, path);
  } catch {}
}

// Returns the remembered path (once) and forgets it.
export function takeAfterLogin() {
  try {
    const path = sessionStorage.getItem(PATH_KEY);
    sessionStorage.removeItem(PATH_KEY);
    if (path && path.startsWith("/") && !path.startsWith("//")) return path;
  } catch {}
  return null;
}

export function saveDraft(draft) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {}
}

export function takeDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    sessionStorage.removeItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
