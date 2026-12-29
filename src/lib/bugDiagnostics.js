import { APP_BUILD_DATE, APP_BUILD_LABEL, APP_VERSION } from '@/lib/appVersion';

export const FEEDBACK_EMAIL = 'danielle@projectfibre.com';
const DEFAULT_FEEDBACK_ENDPOINT_URL = `https://formsubmit.co/ajax/${FEEDBACK_EMAIL}`;
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_MAILTO_URL_LENGTH = 1900;
const DISABLED_ENDPOINT_RE = /^(disabled|false|off|none|null|0)$/i;

export function resolveFeedbackEndpointUrl(rawOverride) {
  const configured = String(
    rawOverride ??
      import.meta.env?.VITE_FEEDBACK_ENDPOINT ??
      import.meta.env?.VITE_FEEDBACK_ENDPOINT_URL ??
      ''
  )
    .trim()
    .replace(/^['"]|['"]$/g, '');

  if (DISABLED_ENDPOINT_RE.test(configured)) {
    return '';
  }

  if (!configured) {
    return DEFAULT_FEEDBACK_ENDPOINT_URL;
  }

  // Allow relative same-origin API paths if configured (e.g. /api/feedback).
  if (configured.startsWith('/') && !configured.startsWith('//')) {
    return configured;
  }

  try {
    const parsed = new URL(configured);
    const isLoopback =
      parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (parsed.protocol !== 'https:' && !(isLoopback && parsed.protocol === 'http:')) {
      return '';
    }
    // FormSubmit AJAX requires the /ajax/ path prefix so requests don't 302-redirect to HTML.
    if (
      /(^|\.)formsubmit\.co$/i.test(parsed.hostname) &&
      !parsed.pathname.startsWith('/ajax/')
    ) {
      parsed.pathname = `/ajax/${parsed.pathname.replace(/^\/+/, '')}`;
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export const FEEDBACK_ENDPOINT_URL = resolveFeedbackEndpointUrl();
export const IS_DIRECT_FEEDBACK_ENABLED = Boolean(FEEDBACK_ENDPOINT_URL);

const UUID_SEGMENT_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function sanitizeRoutePath(pathname = '/') {
  const raw = String(pathname || '/').split('?')[0].split('#')[0] || '/';
  return (
    raw
      .split('/')
      .map((seg) => (UUID_SEGMENT_RE.test(seg) ? ':id' : seg))
      .join('/') || '/'
  );
}

export function getSanitizedOriginUrl(pathname = '/') {
  if (typeof window === 'undefined' || !window.location?.origin) return '';
  return `${window.location.origin}${sanitizeRoutePath(pathname)}`;
}

export function resolveViewLabel(pathname = '/', viewContext = null) {
  if (viewContext?.viewLabel) return viewContext.viewLabel;
  const path = sanitizeRoutePath(pathname);
  if (path.startsWith('/try/warping')) return 'Warping Companion (Try It Out)';
  if (path.startsWith('/try/weaving')) return 'Weaving Companion (Try It Out)';
  if (path === '/try') return 'Draft Editor (Try It Out)';
  if (path.startsWith('/editor')) return 'Draft Editor';
  if (path.startsWith('/companion/warping')) return 'Warping Companion';
  if (path.startsWith('/companion/weaving')) return 'Weaving Companion';
  if (path.startsWith('/library')) return 'Draft Library';
  if (path.startsWith('/stash')) return 'Yarn Stash';
  if (path.startsWith('/completed')) return 'Completed Project';
  if (path.startsWith('/about')) return 'About';
  if (path.startsWith('/contact')) return 'Contact';
  if (path.startsWith('/privacy')) return 'Privacy Policy';
  if (path === '/') return 'Landing Page';
  return path;
}

export function defaultBugAreaForView(pathname = '/', viewContext = null) {
  const label = resolveViewLabel(pathname, viewContext);
  if (label.includes('Try It Out')) return 'Try It Out Mode';
  if (label.includes('Warping Companion')) return 'Warping Companion';
  if (label.includes('Weaving Companion')) return 'Weaving Companion';
  if (label.includes('Draft Editor')) return 'Draft Editor';
  if (label.includes('Library') || label.includes('Yarn Stash')) return 'Library / Yarn Stash';
  return 'Draft Editor';
}

export function collectBugDiagnostics({ pathname = '/', viewContext = null } = {}) {
  const route = sanitizeRoutePath(pathname);
  const view = resolveViewLabel(pathname, viewContext);
  const isTryMode = Boolean(
    viewContext?.demoMode || route === '/try' || route.startsWith('/try/')
  );
  const mode = isTryMode ? 'Try It Out (local sandbox)' : 'Standard';

  let draftDimensions = 'None open';
  if (
    viewContext &&
    (Number.isFinite(Number(viewContext.warpEnds)) || Number.isFinite(Number(viewContext.shafts)))
  ) {
    const parts = [];
    if (viewContext.shafts) parts.push(`${viewContext.shafts} shafts`);
    if (viewContext.treadles) parts.push(`${viewContext.treadles} treadles`);
    if (viewContext.warpEnds || viewContext.weftPicks) {
      parts.push(`${viewContext.warpEnds || 0} ends × ${viewContext.weftPicks || 0} picks`);
    }
    if (viewContext.doubleWidth) parts.push('Double Width');
    if (parts.length) draftDimensions = parts.join(' · ');
  }

  let viewport = 'Unavailable';
  let device = 'Unavailable';
  let network = 'Unknown';
  if (typeof window !== 'undefined') {
    const dpr = Number(window.devicePixelRatio || 1)
      .toFixed(2)
      .replace(/\.00$/, '');
    viewport = `${window.innerWidth}×${window.innerHeight} (DPR ${dpr})`;
  }
  if (typeof navigator !== 'undefined') {
    const ua = String(navigator.userAgent || '').trim();
    const platform = String(navigator.platform || '').trim();
    device = [platform, ua].filter(Boolean).join(' · ') || 'Browser';
    network = navigator.onLine ? 'Online' : 'Offline';
  }

  return {
    appVersion: APP_VERSION,
    buildDate: APP_BUILD_DATE,
    buildLabel: APP_BUILD_LABEL,
    view,
    route,
    mode,
    draftDimensions,
    viewport,
    device,
    network,
  };
}

export function formatDiagnosticSummary({
  summary = '',
  area = '',
  steps = '',
  diagnostics,
  includeDiagnostics = true,
}) {
  const lines = ['## Project Fibre: Weave — Bug Report', ''];

  const cleanSummary = String(summary || '').trim();
  const cleanArea = String(area || '').trim();
  const cleanSteps = String(steps || '').trim();

  lines.push(`**Summary:** ${cleanSummary || '(not entered yet)'}`);
  if (cleanArea) lines.push(`**Area:** ${cleanArea}`);
  lines.push('');
  lines.push('**Steps / Details:**');
  lines.push(cleanSteps || '(not entered yet)');
  lines.push('');

  if (includeDiagnostics && diagnostics) {
    lines.push('### Diagnostics (Non-Sensitive)');
    lines.push(
      `- App Version: v${diagnostics.appVersion} (Built ${diagnostics.buildLabel} / ${diagnostics.buildDate})`
    );
    lines.push(`- View / Route: ${diagnostics.view} (${diagnostics.route}) · ${diagnostics.mode}`);
    lines.push(`- Draft Dimensions: ${diagnostics.draftDimensions}`);
    lines.push(`- Viewport: ${diagnostics.viewport}`);
    lines.push(`- Browser / Device: ${diagnostics.device}`);
    lines.push(`- Connection: ${diagnostics.network}`);
  } else {
    lines.push('### Diagnostics');
    lines.push('_Diagnostic details omitted by user._');
  }

  return lines.join('\n');
}

export function buildMailtoHref({
  to = FEEDBACK_EMAIL,
  subject = 'Project Fibre: Weave',
  body = '',
}) {
  const prefix = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=`;
  const remainingBudget = Math.max(240, MAX_MAILTO_URL_LENGTH - prefix.length);
  const fullBody = String(body || '');
  const fullEncoded = encodeURIComponent(fullBody);

  if (fullEncoded.length <= remainingBudget) {
    return `${prefix}${fullEncoded}`;
  }

  const truncationNote =
    '\n\n[Trimmed for email link length — please use "Copy Diagnostic Summary" to paste full details.]';
  const noteEncoded = encodeURIComponent(truncationNote);
  const sliceBudget = Math.max(120, remainingBudget - noteEncoded.length);

  // Binary-search largest safe slice so multi-byte / percent-encoded chars stay under budget.
  let low = 0;
  let high = fullBody.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (encodeURIComponent(fullBody.slice(0, mid)).length <= sliceBudget) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }

  const sliced = fullBody.slice(0, low).trimEnd();
  return `${prefix}${encodeURIComponent(`${sliced}${truncationNote}`)}`;
}

function getEndpointHost(endpointUrl) {
  try {
    if (endpointUrl.startsWith('/')) return 'same-origin';
    return new URL(endpointUrl).host || 'external';
  } catch {
    return 'unknown';
  }
}

/**
 * Submits bug reports and feedback forms to the configured AJAX endpoint as JSON,
 * using an AbortController timeout and distinct failure categorization so browser
 * blockers/CORS failures are separated from timeouts and HTTP 4xx/5xx responses.
 */
export async function submitFeedbackEndpoint({
  endpointUrl = FEEDBACK_ENDPOINT_URL,
  recipientEmail = FEEDBACK_EMAIL,
  payload,
  timeoutMs = REQUEST_TIMEOUT_MS,
  signal: externalSignal,
  logContext = 'Feedback',
}) {
  const targetUrl = resolveFeedbackEndpointUrl(endpointUrl);
  if (!targetUrl) {
    return {
      ok: false,
      category: 'disabled',
      status: null,
      skippedFetch: true,
      detail: '',
      userMessage: 'Direct sending is not enabled here.',
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      category: 'offline',
      status: null,
      detail: 'Offline',
      userMessage: 'You appear to be offline.',
    };
  }

  const endpointHost = getEndpointHost(targetUrl);
  const controller = new AbortController();
  let timedOut = false;
  let cancelledByCaller = false;

  const handleExternalAbort = () => {
    cancelledByCaller = true;
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      return {
        ok: false,
        category: 'cancelled',
        status: null,
        aborted: true,
        detail: 'Cancelled before send',
        userMessage: '',
      };
    }
    externalSignal.addEventListener('abort', handleExternalAbort, { once: true });
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    // Send application/json with Accept: application/json per FormSubmit /ajax/ specification
    // and strict-origin-when-cross-origin referrer policy to avoid missing-Referer redirects.
    const response = await fetch(targetUrl, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      referrerPolicy: 'strict-origin-when-cross-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const rawText = await response.text().catch(() => '');
    let data = null;
    if (rawText) {
      try {
        data = JSON.parse(rawText);
      } catch {
        data = null;
      }
    }

    const serverMessage = String(data?.message || '').trim();
    const isActivationNeeded = /activat/i.test(serverMessage);
    const jsonSuccessExplicitlyFalse =
      data && (data.success === false || data.success === 'false');

    if (response.ok && !jsonSuccessExplicitlyFalse && (data !== null || rawText === '')) {
      return {
        ok: true,
        category: 'success',
        status: response.status,
        data,
      };
    }

    if (isActivationNeeded) {
      console.warn(`[${logContext}] Endpoint waiting for email activation`, {
        category: 'activation_required',
        status: response.status,
        endpointHost,
      });
      return {
        ok: false,
        category: 'activation_required',
        status: response.status,
        detail: `HTTP ${response.status} — awaiting inbox activation`,
        userMessage: `Direct sending is waiting for activation at ${recipientEmail}.`,
      };
    }

    if (response.status >= 400 && response.status < 500) {
      console.warn(`[${logContext}] HTTP client error from feedback endpoint`, {
        category: 'http_client_error',
        status: response.status,
        endpointHost,
      });
      const rateLimited = response.status === 429;
      return {
        ok: false,
        category: 'http_client_error',
        status: response.status,
        detail: `HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}`,
        userMessage: rateLimited
          ? 'Too many submissions right now. Please wait a moment and try again.'
          : serverMessage || `Could not send right now (HTTP ${response.status}).`,
      };
    }

    if (response.status >= 500) {
      console.warn(`[${logContext}] HTTP server error from feedback endpoint`, {
        category: 'http_server_error',
        status: response.status,
        endpointHost,
      });
      return {
        ok: false,
        category: 'http_server_error',
        status: response.status,
        detail: `HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}`,
        userMessage: `The feedback service is temporarily unavailable (HTTP ${response.status}).`,
      };
    }

    console.warn(`[${logContext}] Unexpected feedback endpoint response`, {
      category: 'invalid_response',
      status: response.status,
      redirected: Boolean(response.redirected),
      endpointHost,
    });
    return {
      ok: false,
      category: 'invalid_response',
      status: response.status,
      detail: response.redirected
        ? `Unexpected redirect response (HTTP ${response.status})`
        : `Non-JSON or rejected response (HTTP ${response.status})`,
      userMessage: serverMessage || `Could not confirm delivery (HTTP ${response.status}).`,
    };
  } catch (err) {
    if (cancelledByCaller) {
      return {
        ok: false,
        category: 'cancelled',
        status: null,
        aborted: true,
        detail: 'Cancelled by user',
        userMessage: '',
      };
    }

    if (timedOut || err?.name === 'AbortError') {
      console.warn(`[${logContext}] Direct submission timed out`, {
        category: 'timeout',
        timeoutMs,
        endpointHost,
      });
      return {
        ok: false,
        category: 'timeout',
        status: null,
        detail: `Timed out after ${Math.round(timeoutMs / 1000)}s`,
        userMessage: 'Sending timed out.',
      };
    }

    console.warn(`[${logContext}] Browser, network, blocker, or CORS blocked direct send`, {
      category: 'network_or_blocked',
      errorName: err?.name || 'Error',
      endpointHost,
    });
    return {
      ok: false,
      category: 'network_or_blocked',
      status: null,
      detail: 'Request blocked by browser or network',
      userMessage: "Couldn't send directly from your browser.",
    };
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', handleExternalAbort);
    }
  }
}
