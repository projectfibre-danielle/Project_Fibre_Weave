/**
 * Single source of truth for Project Fibre: Weave release metadata and changelog.
 * Version and build date are injected at build time via Vite `define`.
 * Version dismissal is strictly client-local (never synced to Supabase).
 */
/* global __APP_VERSION__, __APP_BUILD_DATE__, __APP_BUILD_LABEL__ */

export const APP_VERSION =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.5.0';
export const APP_BUILD_DATE =
  typeof __APP_BUILD_DATE__ !== 'undefined' ? __APP_BUILD_DATE__ : '2026-12-30';
export const APP_BUILD_LABEL =
  typeof __APP_BUILD_LABEL__ !== 'undefined' ? __APP_BUILD_LABEL__ : 'Dec 30, 2026';

export const LAST_SEEN_VERSION_KEY = 'lastSeenVersion';
const TRY_SESSION_SEEN_KEY = 'pfw:tryLastSeenVersion';

export const CHANGELOG_RELEASES = [
  {
    version: APP_VERSION,
    date: APP_BUILD_LABEL,
    title: 'Double Width Layer Fix, Treadle Reordering, Draft Display Modes & Export Updates',
    highlights: [
      {
        heading: 'Double Width Layer Fix & T / B Toggle Reliability',
        detail:
          'Fixed Double Width top/bottom layer detection so treadles assigned T always display the top layer and treadles assigned B always display the bottom layer — including after reordering treadles or swapping T/B assignments across rising shaft, sinking shaft, and countermarch looms. Blank unused treadles are ignored, and rapid T/B clicks always apply cleanly to the latest state.',
      },
      {
        heading: 'Treadle Numbers & Drag-and-Drop Reordering',
        detail:
          'Added treadle numbers (1, 2, 3, …) directly above each Tie-up column with drag-and-drop and arrow-key reordering that keeps tie-ups, countermarch states, T/B layers, and treadling in sync.',
      },
      {
        heading: 'Draft Settings & Cell Display Modes',
        detail:
          'Renamed Loom settings to Draft settings and moved it into the Editor toolbar. Choose how filled cells render — Filled box (default), Numbers (shaft numbers for Threading/Tie-up and treadle numbers for Treadling), or "X" mark — consistently across grids, previews, Undo/Redo, and Try It Out.',
      },
      {
        heading: 'Movable, Pinnable Toolbar & Tie-Up Controls',
        detail:
          'Dock the Editor toolbar at the top, left, or right edge and pin it while scrolling (including on iPad). Removed the picker tool and +New toolbar button, moved Double width out of the toolbar to Draft settings and directly below Tabletop / multiple treadles above the Tie-up without shifting the grid, and enabled direct Copy & Paste for warp and weft colors.',
      },
      {
        heading: 'Manila-Folder Tabs & Highlighted Yardage',
        detail:
          'Moved section titles into larger, legible manila-folder-style tabs across desktop and iPad widths, and bolded/highlighted warp, weft, and yardage/meterage values in the Yarns Used summary.',
      },
      {
        heading: 'Multi-Project Warp, Fringe & Gap Cleanup',
        detail:
          'Renamed "Projects on this warp" to "Project types on this warp", removed the custom multiplier, consolidated fringe inputs to Start fringe and End fringe (migrating legacy drafts cleanly), switched to Fixed gap length between projects ((N − 1) × gap with no outer gaps), and removed yarn count and the setts preset box above Yarns Used.',
      },
      {
        heading: 'PNG Export Options',
        detail:
          'Added an export mode selector for Draft only, Draft and notes, or Notes only, plus checkboxes to choose exactly which note sections to include.',
      },
      {
        heading: 'Compact Completed Project Previews',
        detail:
          'Replaced stored PNG previews on completed project cards with compact draft JSON and crisp, viewport-gated on-demand HTML5 Canvas previews (with lazy PNG download and legacy PNG fallback).',
      },
      {
        heading: 'In-App Report Bug & Optional Endpoint Handling',
        detail:
          'Updated Report Bug to submit directly in-app (reusing the feedback endpoint when configured) with a renamed "Report Bug" button, simpler plain-language copy, and a single Copy Diagnostic Summary / email fallback. Treated VITE_FEEDBACK_ENDPOINT as optional so unset or disabled builds skip background requests cleanly.',
      },
      {
        heading: 'Help Guide & Preview Accuracy',
        detail:
          'Audited and updated Help text, captions, and mini previews (including the Draft settings Filled box preview) to match every UI, toolbar, sett, fringe, gap, display mode, and Double Width change.',
      },
    ],
  },
  {
    version: '1.4.0',
    date: 'Dec 29, 2026',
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
        heading: 'Try It Out Sandbox & WIF Exchange',
        detail:
          'Experiment freely at /try with a live Point Twill draft, Color Sett builder, Project Notes, Read-Only Preview Plan, and both Warping & Weaving Companions (zero saving, printing, or exporting), and exchange WIF 1.1 / Liftplan files.',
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
