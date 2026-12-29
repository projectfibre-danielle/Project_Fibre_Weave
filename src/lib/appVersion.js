/**
 * Single source of truth for Project Fibre: Weave release metadata and changelog.
 * Version and build date are injected at build time via Vite `define`.
 * Version dismissal is strictly client-local (never synced to Supabase).
 */
/* global __APP_VERSION__, __APP_BUILD_DATE__, __APP_BUILD_LABEL__ */

export const APP_VERSION =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.4.0';
export const APP_BUILD_DATE =
  typeof __APP_BUILD_DATE__ !== 'undefined' ? __APP_BUILD_DATE__ : '2026-12-29';
export const APP_BUILD_LABEL =
  typeof __APP_BUILD_LABEL__ !== 'undefined' ? __APP_BUILD_LABEL__ : 'Dec 29, 2026';

export const LAST_SEEN_VERSION_KEY = 'lastSeenVersion';
const TRY_SESSION_SEEN_KEY = 'pfw:tryLastSeenVersion';

export const CHANGELOG_RELEASES = [
  {
    version: APP_VERSION,
    date: APP_BUILD_LABEL,
    title: 'Color Setts, Canvas Performance, Double Width & Multi-Project Planning',
    highlights: [
      {
        heading: 'Warp & Weft Color Sett',
        detail:
          'Opens pre-filled with your active draft’s warp or weft color sequence (or the Heritage Plum Tartan preset on a new blank draft), with 0.1× precision scaling and clean Paste / Import.',
      },
      {
        heading: 'Zoom & Quick Draw Performance',
        detail:
          'Smooth zoomed-out Canvas rendering down to 25% across drafts up to 600×600 ends/picks, plus batched Quick Draw strokes without pointer lag.',
      },
      {
        heading: 'Double Width Fold & T / B Layers',
        detail:
          'Switch between Fold: Left and Fold: Right, assign treadles to Top (T) or Bottom (B) layers, and preview split drawdowns with Selvedge ↔ Fold shuttle tracking across all loom modes.',
      },
      {
        heading: 'Turn Draft & Mirror / Flip',
        detail:
          'Rotate drafts 90° with automatic shed/tie-up inversion, or mirror Warp Colors, Threading, Weft Colors, and Treadling independently with full Undo / Redo.',
      },
      {
        heading: 'Warping & Weaving Companions',
        detail:
          'View Total Heddles per Shaft right below Warp Color Order (grid + repeat totals with optional add/remove delta), collapse any companion card for your session (keeping pinned top views visible), and pin the Treadling & Weft Column in Weaving Companion.',
      },
      {
        heading: 'Multi-Project Warp Planning & Exports',
        detail:
          'Combine multiple projects on one warp in Project Notes, check stash yarn sufficiency, print or export PDF warp plans, and round-trip colors, double-width layers, repeat brackets, and notes in WIF 1.1, JSON, and PNG exports.',
      },
      {
        heading: 'Try It Out Sandbox & Report Bug',
        detail:
          'Experiment freely at /try with a live Point Twill draft, Color Sett builder, Project Notes, Read-Only Preview Plan, and both Warping & Weaving Companions (zero saving, printing, or exporting), or use Report Bug anytime to send or copy non-sensitive diagnostics.',
      },
    ],
  },
];

export function getLastSeenVersion({ isTryMode = false } = {}) {
  if (typeof window === 'undefined') return null;
  try {
    if (isTryMode) {
      return (
        window.sessionStorage.getItem(TRY_SESSION_SEEN_KEY) ||
        window.localStorage.getItem(LAST_SEEN_VERSION_KEY)
      );
    }
    return window.localStorage.getItem(LAST_SEEN_VERSION_KEY);
  } catch {
    return null;
  }
}

export function markVersionSeen(version = APP_VERSION, { isTryMode = false } = {}) {
  if (typeof window === 'undefined') return;
  try {
    if (isTryMode) {
      // Try It Out dismissal is strictly local/session-only (never persists to account or cross-session storage).
      window.sessionStorage.setItem(TRY_SESSION_SEEN_KEY, version);
      return;
    }
    window.localStorage.setItem(LAST_SEEN_VERSION_KEY, version);
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}
