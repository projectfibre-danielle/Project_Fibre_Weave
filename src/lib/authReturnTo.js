// Shared by the auth pages to validate ?returnTo= redirects safely.
// Requires the resolved path to stay same-origin with a single leading slash.
export function safeReturnTo() {
  const raw = new URLSearchParams(window.location.search).get("returnTo");
  if (!raw) return "/";
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin) return "/";
    for (const p of ["access_token", "refresh_token", "code", "token"]) {
      url.searchParams.delete(p);
    }
    let path = url.pathname + url.search;
    const base = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
    if (base && base !== "/" && path.startsWith(base)) {
      path = path.slice(base.length) || "/";
    }
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "/";
    return path;
  } catch {
    return "/";
  }
}

