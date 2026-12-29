import { APP_BUILD_DATE, APP_BUILD_LABEL, APP_VERSION } from '@/lib/appVersion';

export const FEEDBACK_EMAIL = 'danielle@projectfibre.com';
export const FEEDBACK_ENDPOINT_URL = 'https://formsubmit.co/ajax/danielle@projectfibre.com';

const UUID_SEGMENT_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function sanitizeRoutePath(pathname = '/') {
  const raw = String(pathname || '/').split('?')[0].split('#')[0] || '/';
  return raw
    .split('/')
    .map((seg) => (UUID_SEGMENT_RE.test(seg) ? ':id' : seg))
    .join('/') || '/';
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
    lines.push(`- App Version: v${diagnostics.appVersion} (Built ${diagnostics.buildLabel} / ${diagnostics.buildDate})`);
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
