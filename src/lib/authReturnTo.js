// Shared by auth pages and AuthContext to validate same-origin redirects
// and strip sensitive OAuth/PKCE/OTP parameters from browser URLs.

const SENSITIVE_AUTH_PARAMS = [
  'access_token',
  'refresh_token',
  'provider_token',
  'provider_refresh_token',
  'expires_in',
  'expires_at',
  'token_type',
  'code',
  'token',
  'token_hash',
  'type',
  'message',
  'error',
  'error_code',
  'error_description',
];

const AUTH_LOOP_PATHS = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/email-change',
]);

const OAUTH_RETURN_KEY = 'pfw:oauth-return-to';

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;

export function sanitizeInternalPath(raw, fallback = '/') {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  // Reject control characters (including tabs/newlines) and backslashes
  // that can bypass path checks in older browsers or routers.
  if (CONTROL_CHARS_RE.test(trimmed) || trimmed.includes('\\')) return fallback;
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback;

  try {
    const origin = window.location.origin;
    const url = new URL(trimmed, origin);
    if (url.origin !== origin) return fallback;
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return fallback;

    for (const p of SENSITIVE_AUTH_PARAMS) {
      url.searchParams.delete(p);
    }

    let pathname = url.pathname;
    const base = (import.meta.env?.BASE_URL || '/').replace(/\/$/, '');
    if (base && base !== '/' && pathname.startsWith(base)) {
      pathname = pathname.slice(base.length) || '/';
    }

    if (
      !pathname.startsWith('/') ||
      pathname.startsWith('//') ||
      pathname.includes('\\') ||
      CONTROL_CHARS_RE.test(pathname)
    ) {
      return fallback;
    }

    if (AUTH_LOOP_PATHS.has(pathname.replace(/\/+$/, '') || '/')) {
      return fallback;
    }

    const search = url.searchParams.toString();
    return search ? `${pathname}?${search}` : pathname;
  } catch {
    return fallback;
  }
}

export function safeReturnTo(fallback = '/') {
  if (typeof window === 'undefined') return fallback;
  const raw = new URLSearchParams(window.location.search).get('returnTo');
  return sanitizeInternalPath(raw, fallback);
}

export function saveOAuthReturnTo(path) {
  if (typeof window === 'undefined') return;
  try {
    const safe = sanitizeInternalPath(path, '/');
    window.sessionStorage.setItem(OAUTH_RETURN_KEY, safe);
  } catch {
    // Ignore storage errors
  }
}

export function consumeOAuthReturnTo(fallback = '/') {
  if (typeof window === 'undefined') return fallback;
  try {
    const stored = window.sessionStorage.getItem(OAUTH_RETURN_KEY);
    window.sessionStorage.removeItem(OAUTH_RETURN_KEY);
    if (!stored) return safeReturnTo(fallback);
    return sanitizeInternalPath(stored, fallback);
  } catch {
    return safeReturnTo(fallback);
  }
}

export function readAuthCallbackError() {
  if (typeof window === 'undefined') return null;
  const searchParams = new URLSearchParams(window.location.search);
  const hashRaw = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : '';
  const hashParams = new URLSearchParams(hashRaw);

  const errorCode =
    searchParams.get('error_code') ||
    hashParams.get('error_code') ||
    searchParams.get('error') ||
    hashParams.get('error');

  if (!errorCode) return null;

  return {
    code: String(errorCode).toLowerCase(),
    message: String(
      searchParams.get('error_description') ||
        hashParams.get('error_description') ||
        ''
    ),
  };
}

// Reads Supabase's informational email-change confirmation message (e.g., when
// double confirmation requires clicking the link sent to the other inbox).
export function readAuthCallbackNotice() {
  if (typeof window === 'undefined') return '';
  const searchParams = new URLSearchParams(window.location.search);
  const hashRaw = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : '';
  const hashParams = new URLSearchParams(hashRaw);

  const raw =
    searchParams.get('message') ||
    hashParams.get('message') ||
    '';

  if (!raw) return '';
  // Normalize known Supabase double-confirmation wording safely rather than echoing arbitrary query strings.
  const lower = raw.toLowerCase();
  if (/other email|proceed to confirm/.test(lower)) {
    return 'partial_confirm';
  }
  if (/confirmed|email.*updated|email.*changed/.test(lower)) {
    return 'confirmed';
  }
  return 'generic';
}

export function stripAuthUrlParams() {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    let changed = false;

    for (const p of SENSITIVE_AUTH_PARAMS) {
      if (url.searchParams.has(p)) {
        url.searchParams.delete(p);
        changed = true;
      }
    }

    if (url.hash) {
      const hashRaw = url.hash.slice(1);
      const hasSensitiveHash = SENSITIVE_AUTH_PARAMS.some((p) =>
        new RegExp(`(^|&)${p}=`).test(hashRaw)
      );
      if (hasSensitiveHash) {
        url.hash = '';
        changed = true;
      }
    }

    if (changed) {
      const next = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(null, '', next);
    }
  } catch {
    // Ignore history errors
  }
}
