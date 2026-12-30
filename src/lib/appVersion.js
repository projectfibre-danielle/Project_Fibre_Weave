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
        heading: 'Draft Settings, Movable Toolbar & Tie-Up Layout',
        detail:
          'Open Draft settings in the Editor tools bar to choose Filled box, Numbers, or "X" mark displays, toggle Double width (with Fold: Left | Right), or resize shafts and treadles; toggle Tabletop / multiple treadles and Double width stacked directly below Countermarch Loom above the Tie-up without shifting grids, dock the toolbar at Top, Left, or Right and Pin it while scrolling, copy/paste Warp and Weft color sequences directly, and browse sections with titles integrated inside manila-folder tabs.',
      },
      {
        heading: 'Compact Completed Project Previews',
        detail:
          'Completed Project note cards now save lightweight compact draft JSON instead of large stored PNGs and render crisp HTML5 Canvas previews on demand as they scroll into view (with lazy Download PNG generation on the note card).',
      },
      {
        heading: 'Warping & Weaving Companions',
        detail:
          'View Total Heddles per Shaft right below Warp Color Order (grid + repeat totals with optional add/remove delta), collapse any companion card for your session (keeping pinned top views visible), and pin the Treadling & Weft Column in Weaving Companion.',
      },
      {
        heading: 'Multi-Project Warp Planning, Highlighted Yardage & PNG Options',
        detail:
          'Plan multiple project types on one warp in Project Notes with Start & End fringe, Fixed gap length between projects ((N − 1) × gap), and highlighted Warp & Weft yardage in Yarns Used; preview or print multi-page plans, exchange WIF 1.1 / Liftplan files, and click Export to choose Draft & notes, Draft only, or Notes only with individual note section checkboxes.',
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
