/**
 * Editable draft file format (JSON).
 * A saved draft is a plain, human-readable object that can be edited in any
 * text editor and re-opened in the app.
 */

import { wifToDraft } from '@/lib/wif';
import { APP_BUILD_DATE, APP_VERSION } from '@/lib/appVersion';

const DEFAULT_WARP_COLOR = '#2d1f3d';
const DEFAULT_WEFT_COLOR = '#e8b4c8';

function emptyGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(false));
}

function normalizeGrid(arr, rows, cols) {
  const grid = emptyGrid(rows, cols);
  if (Array.isArray(arr)) {
    for (let r = 0; r < Math.min(rows, arr.length); r++) {
      const row = arr[r];
      if (Array.isArray(row)) {
        for (let c = 0; c < Math.min(cols, row.length); c++) {
          grid[r][c] = !!row[c];
        }
      }
    }
  }
  return grid;
}

function normalizeColors(arr, count, fallback) {
  return Array.from({ length: count }, (_, i) => (Array.isArray(arr) && arr[i]) || fallback);
}

// Build the editable file object for the given draft.
export function draftToFile(draft, title, notes, { doubleWidth = false, foldSide = 'left' } = {}) {
  return {
    format: 'crossweave-draft',
    version: 1,
    app_version: APP_VERSION,
    build_date: APP_BUILD_DATE,
    title,
    notes,
    shafts: draft.shafts,
    treadles: draft.treadles,
    warp_ends: draft.warpEnds,
    weft_picks: draft.weftPicks,
    double_width: Boolean(doubleWidth),
    fold_side: foldSide === 'right' ? 'right' : 'left',
    threading: draft.threading,
    tie_up: draft.tieUp,
    treadling: draft.treadling,
    treadle_layers: Array.from({ length: draft.treadles }, (_, t) => (draft.treadleLayers?.[t] === 'B' ? 'B' : 'T')),
    warp_colors: draft.warpColors,
    weft_colors: draft.weftColors,
  };
}

// Read either a .wif draft or an edited JSON draft file's text.
export function draftFromText(text, filename = '') {
  const isWif = /\.wif$/i.test(filename) || String(text).trimStart().startsWith('[');
  return isWif ? wifToDraft(text) : fileToDraft(JSON.parse(text));
}

// Parse an edited file back into editor state.
export function fileToDraft(data) {
  const shafts = Math.max(1, parseInt(data?.shafts, 10) || 4);
  const treadles = Math.max(1, parseInt(data?.treadles, 10) || 4);
  const warpEnds = Math.max(1, parseInt(data?.warp_ends, 10) || 24);
  const weftPicks = Math.max(1, parseInt(data?.weft_picks, 10) || 24);

  return {
    title: data?.title || 'Untitled Draft',
    notes: data?.notes || '',
    doubleWidth: Boolean(data?.double_width),
    foldSide: data?.fold_side === 'right' ? 'right' : 'left',
    state: {
      shafts,
      treadles,
      warpEnds,
      weftPicks,
      threading: normalizeGrid(data?.threading, warpEnds, shafts),
      tieUp: normalizeGrid(data?.tie_up, treadles, shafts),
      treadling: normalizeGrid(data?.treadling, weftPicks, treadles),
      treadleLayers: Array.from({ length: treadles }, (_, t) => (data?.treadle_layers?.[t] === 'B' ? 'B' : 'T')),
      warpColors: normalizeColors(data?.warp_colors, warpEnds, DEFAULT_WARP_COLOR),
      weftColors: normalizeColors(data?.weft_colors, weftPicks, DEFAULT_WEFT_COLOR),
    },
  };
}
