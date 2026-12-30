/**
 * WIF (Weaving Interchange Format 1.1) import / export.
 * Standard CRLF INI format with [CONTENTS] so a draft opens cleanly across
 * desktop and iOS/iPadOS weaving apps, plus [PRIVATE PROJECTFIBRE] for full
 * Project Fibre: Weave state round-tripping.
 */

import { solidHex, marledColor } from '@/lib/yarnEffects';
import { migrateLegacyProjectNotes, normalizeCellDisplayMode } from '@/lib/projectMath';
import { APP_VERSION } from '@/lib/appVersion';

const DEFAULT_WARP_COLOR = '#2d1f3d';
const DEFAULT_WEFT_COLOR = '#e8b4c8';
const EMPTY_PALETTE_BLACK = '#000000';
const EMPTY_PALETTE_WHITE = '#ffffff';

function emptyGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(false));
}

function emptyNumberGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(0));
}

const clampByte = (n) => Math.max(0, Math.min(255, Math.round(n)));

function hexToRgb(hex) {
  let h = String(hex || '').replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const int = parseInt(h, 16);
  if (!Number.isFinite(int) || h.length !== 6) return [0, 0, 0];
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
}

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map((n) => clampByte(n).toString(16).padStart(2, '0')).join('');
}

const oneLine = (v) => String(v || '').replace(/\s+/g, ' ').trim();
const toInt = (v, fallback) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
};

function encodeUtf8Base64(value) {
  const str = String(value ?? '');
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  if (typeof btoa === 'function') {
    return btoa(binary);
  }
  return Buffer.from(bytes).toString('base64');
}

function decodeUtf8Base64(b64) {
  const clean = String(b64 || '').trim();
  if (!clean) return '';
  let bytes;
  if (typeof atob === 'function') {
    const binary = atob(clean);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
  } else {
    bytes = new Uint8Array(Buffer.from(clean, 'base64'));
  }
  return new TextDecoder().decode(bytes);
}

function encodeJsonBase64(obj) {
  return encodeUtf8Base64(JSON.stringify(obj));
}

function decodeJsonBase64(b64, fallback = null) {
  const clean = String(b64 || '').trim();
  if (!clean) return fallback;
  try {
    return JSON.parse(decodeUtf8Base64(clean));
  } catch {
    return fallback;
  }
}

function parseBoolFlag(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  const norm = String(value).trim().toLowerCase();
  if (norm === 'true' || norm === '1' || norm === 'yes') return true;
  if (norm === 'false' || norm === '0' || norm === 'no') return false;
  return fallback;
}

function normalizeTieUpStates(tieUpStates, tieUp, treadles, shafts) {
  return Array.from({ length: treadles }, (_, t) =>
    Array.from({ length: shafts }, (_, s) => {
      const val = tieUpStates?.[t]?.[s];
      if (val === 1 || val === 2 || val === 0) return val;
      return tieUp?.[t]?.[s] ? 1 : 0;
    })
  );
}

function normalizeLayers(treadleLayers, treadles) {
  return Array.from({ length: treadles }, (_, t) =>
    treadleLayers?.[t] === 'B' ? 'B' : 'T'
  );
}

/**
 * Compute standard boolean tie-up rows for WIF [TIEUP] export so external
 * weaving apps render the exact cloth structure in all modes (including Countermarch).
 */
function buildStandardTieUp({ tieUp = [], tieUpStates = [], countermarch = false, treadles = 0, shafts = 0 }) {
  if (!countermarch) {
    return Array.from({ length: treadles }, (_, t) =>
      Array.from({ length: shafts }, (_, s) => Boolean(tieUp?.[t]?.[s]))
    );
  }

  return Array.from({ length: treadles }, (_, t) => {
    const stateRow = tieUpStates?.[t] || [];
    const hasExplicitLift = stateRow.some((v) => v === 1);
    const hasExplicitSink = stateRow.some((v) => v === 2);

    if (hasExplicitLift) {
      return Array.from({ length: shafts }, (_, s) => stateRow[s] === 1);
    }
    if (hasExplicitSink) {
      return Array.from({ length: shafts }, (_, s) => stateRow[s] !== 2);
    }
    return Array.from({ length: shafts }, (_, s) => Boolean(tieUp?.[t]?.[s]));
  });
}

/**
 * Compute lifted shaft numbers (1-based) per pick for WIF 1.1 [LIFTPLAN] export,
 * matching drawdown.js shed logic across rising, sinking, and countermarch modes.
 */
function buildLiftplanRows({
  treadling = [],
  tieUp = [],
  tieUpStates = [],
  weftPicks = 0,
  treadles = 0,
  shafts = 0,
  sinkingShaft = false,
  countermarch = false,
}) {
  const rows = [];
  for (let p = 0; p < weftPicks; p++) {
    const pickRow = treadling?.[p] || [];
    const pressed = [];
    for (let t = 0; t < treadles; t++) {
      if (pickRow[t]) pressed.push(t);
    }

    if (pressed.length === 0) {
      rows.push([]);
      continue;
    }

    const lifted = [];
    if (countermarch) {
      let hasExplicitLift = false;
      let hasExplicitSink = false;
      for (let s = 0; s < shafts; s++) {
        if (pressed.some((t) => tieUpStates?.[t]?.[s] === 1)) hasExplicitLift = true;
        if (pressed.some((t) => tieUpStates?.[t]?.[s] === 2)) hasExplicitSink = true;
      }
      for (let s = 0; s < shafts; s++) {
        const isLifted = pressed.some((t) => tieUpStates?.[t]?.[s] === 1);
        const isSunk = pressed.some((t) => tieUpStates?.[t]?.[s] === 2);
        if (hasExplicitLift ? isLifted : hasExplicitSink ? !isSunk : false) {
          lifted.push(s + 1);
        }
      }
    } else {
      for (let s = 0; s < shafts; s++) {
        const tied = pressed.some((t) => Boolean(tieUp?.[t]?.[s]));
        if (sinkingShaft ? !tied : tied) {
          lifted.push(s + 1);
        }
      }
    }

    rows.push(lifted);
  }
  return rows;
}

function safePrivateLine(key, value) {
  const cleaned = String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
  const safeVal = cleaned.startsWith('[') ? encodeUtf8Base64(cleaned) : cleaned;
  return `${key}=${safeVal}`;
}

// ── Export ─────────────────────────────────────────────────────────────────
export function draftToWif(draft, title, notes, options = {}) {
  const shafts = Math.max(1, toInt(draft?.shafts, 4));
  const treadles = Math.max(1, toInt(draft?.treadles, 4));
  const warpEnds = Math.max(1, toInt(draft?.warpEnds, 24));
  const weftPicks = Math.max(1, toInt(draft?.weftPicks, 24));

  const cleanTitle = oneLine(title) || 'Untitled Draft';
  const cleanAuthor = oneLine(options.author || '');
  const rawNotes = String(notes ?? '');
  const normalizedNotes = rawNotes.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  const countermarch = Boolean(options.countermarch);
  const sinkingShaft = !countermarch && Boolean(options.sinkingShaft);
  const multipleTreadles = !countermarch && Boolean(options.multipleTreadles);
  const asLiftplan = Boolean(options.asLiftplan);
  const doubleWidth = Boolean(options.doubleWidth ?? options.projectNotes?.double_width);
  const foldSide = (options.foldSide ?? options.projectNotes?.fold_side) === 'right' ? 'right' : 'left';

  const rawWarpColors = Array.isArray(draft?.warpColors) ? draft.warpColors : [];
  const rawWeftColors = Array.isArray(draft?.weftColors) ? draft.weftColors : [];

  // Palette — one entry per distinct yarn colour (with safe black/white fallback for empty color state)
  const palette = [];
  const indexOf = new Map();
  const colorIndex = (hex) => {
    const key = String(hex || '').toLowerCase();
    if (!key) return 0;
    if (!indexOf.has(key)) {
      palette.push(key);
      indexOf.set(key, palette.length);
    }
    return indexOf.get(key);
  };

  const warpSolidColors = Array.from({ length: warpEnds }, (_, i) =>
    solidHex(rawWarpColors[i], EMPTY_PALETTE_BLACK)
  );
  const weftSolidColors = Array.from({ length: weftPicks }, (_, i) =>
    solidHex(rawWeftColors[i], EMPTY_PALETTE_WHITE)
  );

  warpSolidColors.forEach(colorIndex);
  weftSolidColors.forEach(colorIndex);

  if (palette.length === 0) {
    colorIndex(EMPTY_PALETTE_BLACK);
    colorIndex(EMPTY_PALETTE_WHITE);
  }

  // Record marled/ombré colors in both legacy check & [PRIVATE PROJECTFIBRE]
  const rawPaletteSeed = [];
  for (let i = 0; i < rawWarpColors.length; i++) {
    const hexes = String(rawWarpColors[i] || '').match(/#[0-9a-fA-F]{3,8}/g);
    if (hexes && hexes.length >= 2) hexes.forEach(colorIndex);
  }
  for (let i = 0; i < rawWeftColors.length; i++) {
    const hexes = String(rawWeftColors[i] || '').match(/#[0-9a-fA-F]{3,8}/g);
    if (hexes && hexes.length >= 2) hexes.forEach(colorIndex);
  }
  void rawPaletteSeed;

  const standardTieUp = buildStandardTieUp({
    tieUp: draft?.tieUp || [],
    tieUpStates: draft?.tieUpStates || [],
    countermarch,
    treadles,
    shafts,
  });
  const tieUpLines = [];
  standardTieUp.forEach((row, t) => {
    const list = row.map((on, s) => (on ? s + 1 : null)).filter(Boolean);
    if (list.length) tieUpLines.push(`${t + 1}=${list.join(',')}`);
  });

  const hasNotes = normalizedNotes.trim().length > 0;
  const noteLines = hasNotes ? normalizedNotes.split('\n') : [];

  const normalizedTieUpStates = normalizeTieUpStates(draft?.tieUpStates, draft?.tieUp, treadles, shafts);
  const liftplanRows = asLiftplan
    ? buildLiftplanRows({
        treadling: draft?.treadling || [],
        tieUp: draft?.tieUp || [],
        tieUpStates: normalizedTieUpStates,
        weftPicks,
        treadles,
        shafts,
        sinkingShaft,
        countermarch,
      })
    : [];

  // Track ONLY standard WIF 1.1 sections actually written; never list [PRIVATE PROJECTFIBRE].
  const contentsKeys = [
    'COLOR PALETTE',
    'COLOR TABLE',
    'WEAVING',
    'WARP',
    'WEFT',
    'WARP COLORS',
    'WEFT COLORS',
    'THREADING',
    ...(asLiftplan
      ? ['LIFTPLAN']
      : [
          ...(tieUpLines.length > 0 ? ['TIEUP'] : []),
          'TREADLING',
        ]),
    'TEXT',
    ...(hasNotes ? ['NOTES'] : []),
  ];

  const L = [];
  L.push('[WIF]');
  L.push('Version=1.1');
  L.push(`Date=${new Date().toISOString().slice(0, 10)}`);
  L.push('Developers=Project Fibre: Weave');
  L.push('Source Program=Project Fibre: Weave');
  L.push(`Source Version=${APP_VERSION}`);
  L.push(`Title=${cleanTitle}`);

  L.push('');
  L.push('[CONTENTS]');
  contentsKeys.forEach((sectionKey) => {
    L.push(`${sectionKey}=true`);
  });

  L.push('');
  L.push('[WEAVING]');
  L.push(`Rising Shed=${asLiftplan ? '1' : sinkingShaft ? '0' : '1'}`);
  L.push(`Shafts=${shafts}`);
  if (!asLiftplan) {
    L.push(`Treadles=${treadles}`);
  }

  L.push('');
  L.push('[WARP]');
  L.push(`Threads=${warpEnds}`);
  L.push('Units=centimeters');
  L.push('Spacing=0.2');
  L.push('Thickness=0.2');

  L.push('');
  L.push('[WEFT]');
  L.push(`Threads=${weftPicks}`);
  L.push('Units=centimeters');
  L.push('Spacing=0.2');
  L.push('Thickness=0.2');

  L.push('');
  L.push('[COLOR PALETTE]');
  L.push('Form=RGB');
  L.push('Range=0,255');
  L.push(`Entries=${palette.length}`);

  L.push('');
  L.push('[COLOR TABLE]');
  palette.forEach((hex, i) => L.push(`${i + 1}=${hexToRgb(hex).join(',')}`));

  L.push('');
  L.push('[WARP COLORS]');
  warpSolidColors.forEach((hex, e) => {
    L.push(`${e + 1}=${indexOf.get(String(hex).toLowerCase()) || 1}`);
  });

  L.push('');
  L.push('[WEFT COLORS]');
  weftSolidColors.forEach((hex, p) => {
    L.push(`${p + 1}=${indexOf.get(String(hex).toLowerCase()) || 1}`);
  });

  L.push('');
  L.push('[THREADING]');
  for (let e = 0; e < warpEnds; e++) {
    const row = draft?.threading?.[e] || [];
    const shaft = row.findIndex(Boolean);
    L.push(`${e + 1}=${shaft >= 0 ? shaft + 1 : 0}`);
  }

  if (asLiftplan) {
    L.push('');
    L.push('[LIFTPLAN]');
    liftplanRows.forEach((lifts, p) => {
      L.push(`${p + 1}=${lifts.length ? lifts.join(',') : 0}`);
    });
  } else {
    if (tieUpLines.length > 0) {
      L.push('');
      L.push('[TIEUP]');
      tieUpLines.forEach((line) => L.push(line));
    }

    L.push('');
    L.push('[TREADLING]');
    for (let p = 0; p < weftPicks; p++) {
      const row = draft?.treadling?.[p] || [];
      const list = row.map((on, t) => (on ? t + 1 : null)).filter(Boolean);
      L.push(`${p + 1}=${list.length ? list.join(',') : 0}`);
    }
  }

  L.push('');
  L.push('[TEXT]');
  L.push(`Title=${cleanTitle}`);
  if (cleanAuthor) {
    L.push(`Author=${cleanAuthor}`);
  }

  if (hasNotes) {
    L.push('');
    L.push('[NOTES]');
    noteLines.forEach((line, i) => {
      L.push(`${i + 1}=${line}`);
    });
  }

  const treadleLayers = normalizeLayers(draft?.treadleLayers, treadles);
  const tieUpStates = normalizedTieUpStates;
  const yarnColorsPayload = {
    warpColors: Array.from({ length: warpEnds }, (_, i) => rawWarpColors[i] || DEFAULT_WARP_COLOR),
    weftColors: Array.from({ length: weftPicks }, (_, i) => rawWeftColors[i] || DEFAULT_WEFT_COLOR),
  };
  const bracketsPayload = {
    threadingBrackets: Array.isArray(draft?.threadingBrackets) ? draft.threadingBrackets : [],
    treadlingBrackets: Array.isArray(draft?.treadlingBrackets) ? draft.treadlingBrackets : [],
  };

  L.push('');
  L.push('[PRIVATE PROJECTFIBRE]');
  L.push('Version=1');
  L.push(safePrivateLine('DoubleWidth', doubleWidth ? 'true' : 'false'));
  L.push(safePrivateLine('FoldSide', foldSide));
  L.push(
    safePrivateLine(
      'CellDisplayMode',
      normalizeCellDisplayMode(options.cellDisplayMode ?? options.projectNotes?.cell_display_mode)
    )
  );
  L.push(safePrivateLine('SinkingShaft', sinkingShaft ? 'true' : 'false'));
  L.push(safePrivateLine('Countermarch', countermarch ? 'true' : 'false'));
  L.push(safePrivateLine('MultipleTreadles', multipleTreadles ? 'true' : 'false'));
  if (asLiftplan) {
    L.push(safePrivateLine('ExportFormat', 'liftplan'));
  }
  L.push(safePrivateLine('TreadleLayersBase64', encodeJsonBase64(treadleLayers)));
  L.push(safePrivateLine('TieUpStatesBase64', encodeJsonBase64(tieUpStates)));
  L.push(safePrivateLine('NotesBase64', encodeUtf8Base64(normalizedNotes)));
  if (options.projectNotes && typeof options.projectNotes === 'object') {
    L.push(safePrivateLine('ProjectNotesBase64', encodeJsonBase64(options.projectNotes)));
  }
  L.push(safePrivateLine('YarnColorsBase64', encodeJsonBase64(yarnColorsPayload)));
  L.push(safePrivateLine('BracketsBase64', encodeJsonBase64(bracketsPayload)));

  // Standard WIF 1.1 requires CRLF line endings
  return L.join('\r\n') + '\r\n';
}

// ── Import ─────────────────────────────────────────────────────────────────
export function wifToDraft(text) {
  const sections = {};
  let current = null;

  String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/).forEach((raw) => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith(';') || trimmed.startsWith('#')) return;
    const header = trimmed.match(/^\[(.+)\]$/);
    if (header) {
      current = header[1].trim().toUpperCase();
      sections[current] = sections[current] || {};
      return;
    }
    if (!current) return;
    const eq = raw.indexOf('=');
    if (eq < 1) return;
    const key = raw.slice(0, eq).trim().toLowerCase();
    // Preserve leading/trailing whitespace in [NOTES] lines while trimming standard sections
    const rawVal = raw.slice(eq + 1);
    sections[current][key] = current === 'NOTES' ? rawVal.replace(/\r$/, '') : rawVal.trim();
  });

  const hasSection = (name) => Boolean(sections[name]);
  const pickSection = (name) => sections[name] || {};
  const weaving = pickSection('WEAVING');
  const warpSec = pickSection('WARP');
  const weftSec = pickSection('WEFT');
  const textSec = pickSection('TEXT');
  const meta = pickSection('WIF');
  const threadingSec = pickSection('THREADING');
  const tieUpSec = pickSection('TIEUP');
  const treadlingSec = pickSection('TREADLING');
  const liftplanSec = pickSection('LIFTPLAN');
  const notesSec = pickSection('NOTES');
  const hasPrivateSection = hasSection('PRIVATE PROJECTFIBRE');
  const privateSec = pickSection('PRIVATE PROJECTFIBRE');

  const maxNumericKey = (sec) =>
    Object.keys(sec).reduce((max, k) => Math.max(max, toInt(k, 0)), 0);

  const shafts = Math.max(1, toInt(weaving.shafts, 4));
  let treadles = Math.max(1, toInt(weaving.treadles, 4));
  const warpEnds = Math.max(1, toInt(warpSec.threads, maxNumericKey(threadingSec) || 24));
  const weftPicks = Math.max(
    1,
    toInt(
      weftSec.threads ?? weftSec.picks,
      Math.max(maxNumericKey(treadlingSec), maxNumericKey(liftplanSec)) || 24
    )
  );

  const risingRaw = String(weaving['rising shed'] ?? '').trim().toLowerCase();
  const sinking =
    risingRaw === '0' ||
    risingRaw === 'false' ||
    risingRaw === 'no' ||
    /sink/i.test(weaving.shedding || '');

  const parseList = (value, max) => String(value)
    .split(/[,\s]+/)
    .map((s) => toInt(s, 0))
    .filter((n) => n >= 1 && n <= max);

  // Colour palette (1-based indices) — prefer [COLOR TABLE], fall back to [COLOR PALETTE]
  const palette = {};
  const paletteMeta = pickSection('COLOR PALETTE');
  const colorTableSec = pickSection('COLOR TABLE');
  const rangeParts = String(paletteMeta.range || '')
    .split(/[,\s]+/)
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n));
  const rangeMin = rangeParts.length >= 2 ? rangeParts[0] : 0;
  const rangeMax = rangeParts.length >= 2 ? rangeParts[1] : 255;

  const parsePaletteEntries = (sec) => {
    Object.entries(sec).forEach(([key, value]) => {
      const index = toInt(key, 0);
      if (index < 1) return;
      const parts = String(value)
        .split(/[,\s]+/)
        .map((n) => Number(n))
        .filter((n) => Number.isFinite(n));
      if (parts.length < 3) return;
      const scale = (n) => {
        if (rangeMax > rangeMin && rangeMax !== 255) {
          return ((n - rangeMin) / (rangeMax - rangeMin)) * 255;
        }
        return n;
      };
      const rgb = parts.slice(0, 3).map((n) => clampByte(scale(n)));
      palette[index] = rgbToHex(rgb[0], rgb[1], rgb[2]);
    });
  };

  parsePaletteEntries(colorTableSec);
  if (Object.keys(palette).length === 0) {
    parsePaletteEntries(paletteMeta);
  }

  const threading = emptyGrid(warpEnds, shafts);
  Object.entries(threadingSec).forEach(([key, value]) => {
    const end = toInt(key, 0);
    if (end < 1 || end > warpEnds) return;
    parseList(value, shafts).forEach((shaft) => { threading[end - 1][shaft - 1] = true; });
  });

  let tieUp = emptyGrid(treadles, shafts);
  Object.entries(tieUpSec).forEach(([key, value]) => {
    const treadle = toInt(key, 0);
    if (treadle < 1 || treadle > treadles) return;
    parseList(value, shafts).forEach((shaft) => { tieUp[treadle - 1][shaft - 1] = true; });
  });

  // For external sinking-shed files (without [PRIVATE PROJECTFIBRE]), normalize to rising shed.
  if (sinking && !hasPrivateSection) {
    for (let t = 0; t < treadles; t++) {
      for (let s = 0; s < shafts; s++) tieUp[t][s] = !tieUp[t][s];
    }
  }

  let treadling = emptyGrid(weftPicks, treadles);
  let hasTreadlingEntries = false;
  Object.entries(treadlingSec).forEach(([key, value]) => {
    const pick = toInt(key, 0);
    if (pick < 1 || pick > weftPicks) return;
    const list = parseList(value, treadles);
    if (list.length > 0) hasTreadlingEntries = true;
    list.forEach((treadle) => { treadling[pick - 1][treadle - 1] = true; });
  });

  // Standard WIF 1.1 [LIFTPLAN] support when an external file uses liftplan instead of treadling/tieup.
  const liftplanEntries = Object.entries(liftplanSec)
    .map(([key, value]) => ({ pick: toInt(key, 0), lifts: parseList(value, shafts) }))
    .filter((entry) => entry.pick >= 1 && entry.pick <= weftPicks);

  if (!hasTreadlingEntries && liftplanEntries.length > 0) {
    const uniqueKeys = [];
    const comboMap = new Map();
    liftplanEntries.forEach(({ lifts }) => {
      if (lifts.length === 0) return;
      const sorted = [...new Set(lifts)].sort((a, b) => a - b);
      const sig = sorted.join(',');
      if (!comboMap.has(sig)) {
        comboMap.set(sig, sorted);
        uniqueKeys.push(sig);
      }
    });

    if (uniqueKeys.length > 0 && uniqueKeys.length <= 18) {
      treadles = Math.max(treadles, uniqueKeys.length);
      tieUp = emptyGrid(treadles, shafts);
      treadling = emptyGrid(weftPicks, treadles);
      uniqueKeys.forEach((sig, t) => {
        comboMap.get(sig).forEach((s) => { tieUp[t][s - 1] = true; });
      });
      liftplanEntries.forEach(({ pick, lifts }) => {
        if (!lifts.length) return;
        const sig = [...new Set(lifts)].sort((a, b) => a - b).join(',');
        const treadleIdx = uniqueKeys.indexOf(sig);
        if (treadleIdx >= 0) treadling[pick - 1][treadleIdx] = true;
      });
    } else if (uniqueKeys.length > 18) {
      // Direct tie-up fallback: one treadle per shaft with multi-treadle picks
      treadles = Math.max(treadles, shafts);
      tieUp = emptyGrid(treadles, shafts);
      treadling = emptyGrid(weftPicks, treadles);
      for (let s = 0; s < shafts; s++) tieUp[s][s] = true;
      liftplanEntries.forEach(({ pick, lifts }) => {
        lifts.forEach((s) => { treadling[pick - 1][s - 1] = true; });
      });
    }
  }

  const readColors = (sectionName, count, fallback) => {
    const colors = Array(count).fill(fallback);
    Object.entries(pickSection(sectionName)).forEach(([key, value]) => {
      const index = toInt(key, 0);
      if (index < 1 || index > count) return;
      const hex = palette[toInt(value, 0)];
      if (hex) colors[index - 1] = hex;
    });
    return colors;
  };

  // Rebuild marled yarn from legacy [CROSSWEAVE MARLED] section if present
  const marledSec = pickSection('CROSSWEAVE MARLED');
  const applyMarled = (colors, side) => {
    Object.entries(marledSec).forEach(([key, value]) => {
      const match = key.match(/^(warp|weft)(\d+)$/);
      if (!match || match[1] !== side) return;
      const index = toInt(match[2], 0);
      if (index < 1 || index > colors.length) return;
      const pair = value.split('|').map((h) => solidHex(h, '')).filter(Boolean);
      if (pair.length < 2) return;
      colors[index - 1] = marledColor(pair[0], pair[1]);
    });
    return colors;
  };

  let warpColors = applyMarled(readColors('WARP COLORS', warpEnds, DEFAULT_WARP_COLOR), 'warp');
  let weftColors = applyMarled(readColors('WEFT COLORS', weftPicks, DEFAULT_WEFT_COLOR), 'weft');

  // Reconstruct standard [NOTES] lines (1=..., 2=..., ...)
  const noteKeys = Object.keys(notesSec)
    .map((k) => toInt(k, 0))
    .filter((n) => n >= 1)
    .sort((a, b) => a - b);
  const standardNotes = noteKeys.length > 0
    ? noteKeys.map((n) => notesSec[String(n)] ?? '').join('\n')
    : (textSec.notes || '');

  // Defaults for external WIF files (without [PRIVATE PROJECTFIBRE])
  let notes = standardNotes;
  let countermarch = false;
  let sinkingShaft = false;
  let doubleWidth = false;
  let foldSide = 'left';
  let treadleLayers = normalizeLayers([], treadles);
  let tieUpStates = emptyNumberGrid(treadles, shafts);
  let projectNotes = null;
  let threadingBrackets = [];
  let treadlingBrackets = [];
  const hasMultiPick = treadling.some((row) => row.filter(Boolean).length > 1);
  let multipleTreadles = hasMultiPick;

  if (hasPrivateSection) {
    const isLiftplanExport = String(privateSec.exportformat || '').toLowerCase() === 'liftplan';
    countermarch = isLiftplanExport ? false : parseBoolFlag(privateSec.countermarch, false);
    sinkingShaft = isLiftplanExport || countermarch ? false : parseBoolFlag(privateSec.sinkingshaft, sinking);
    doubleWidth = parseBoolFlag(privateSec.doublewidth, false);
    foldSide = String(privateSec.foldside || '').toLowerCase() === 'right' ? 'right' : 'left';
    multipleTreadles = isLiftplanExport
      ? hasMultiPick
      : countermarch
        ? false
        : parseBoolFlag(privateSec.multipletreadles, hasMultiPick);

    if (typeof privateSec.notesbase64 === 'string') {
      try {
        notes = decodeUtf8Base64(privateSec.notesbase64);
      } catch {
        notes = standardNotes;
      }
    }

    const decodedLayers = decodeJsonBase64(privateSec.treadlelayersbase64, null);
    if (Array.isArray(decodedLayers)) {
      treadleLayers = normalizeLayers(decodedLayers, treadles);
    }

    const decodedStates = isLiftplanExport ? null : decodeJsonBase64(privateSec.tieupstatesbase64, null);
    if (Array.isArray(decodedStates)) {
      tieUpStates = normalizeTieUpStates(decodedStates, tieUp, treadles, shafts);
    } else {
      tieUpStates = normalizeTieUpStates(null, tieUp, treadles, shafts);
    }

    const decodedProjectNotes = decodeJsonBase64(privateSec.projectnotesbase64, null);
    const privateCellMode = privateSec.celldisplaymode
      ? normalizeCellDisplayMode(privateSec.celldisplaymode)
      : null;
    if (decodedProjectNotes && typeof decodedProjectNotes === 'object') {
      projectNotes = migrateLegacyProjectNotes({
        ...decodedProjectNotes,
        double_width: doubleWidth,
        fold_side: foldSide,
        cell_display_mode: privateCellMode || normalizeCellDisplayMode(decodedProjectNotes.cell_display_mode),
      });
    } else if (privateCellMode) {
      projectNotes = { cell_display_mode: privateCellMode };
    }

    const decodedYarnColors = decodeJsonBase64(privateSec.yarncolorsbase64, null);
    if (decodedYarnColors && typeof decodedYarnColors === 'object') {
      if (Array.isArray(decodedYarnColors.warpColors) && decodedYarnColors.warpColors.length) {
        warpColors = Array.from(
          { length: warpEnds },
          (_, i) => decodedYarnColors.warpColors[i] || warpColors[i] || DEFAULT_WARP_COLOR
        );
      }
      if (Array.isArray(decodedYarnColors.weftColors) && decodedYarnColors.weftColors.length) {
        weftColors = Array.from(
          { length: weftPicks },
          (_, i) => decodedYarnColors.weftColors[i] || weftColors[i] || DEFAULT_WEFT_COLOR
        );
      }
    }

    const decodedBrackets = decodeJsonBase64(privateSec.bracketsbase64, null);
    if (decodedBrackets && typeof decodedBrackets === 'object') {
      if (Array.isArray(decodedBrackets.threadingBrackets)) {
        threadingBrackets = decodedBrackets.threadingBrackets;
      }
      if (Array.isArray(decodedBrackets.treadlingBrackets)) {
        treadlingBrackets = decodedBrackets.treadlingBrackets;
      }
    }
  } else {
    tieUpStates = normalizeTieUpStates(null, tieUp, treadles, shafts);
  }

  return {
    title: textSec.title || meta.title || 'Imported Draft',
    author: textSec.author || '',
    notes,
    sinkingShaft,
    countermarch,
    multipleTreadles,
    doubleWidth,
    foldSide,
    projectNotes,
    state: {
      shafts,
      treadles,
      warpEnds,
      weftPicks,
      threading,
      tieUp,
      tieUpStates,
      treadling,
      treadleLayers,
      warpColors,
      weftColors,
      threadingBrackets,
      treadlingBrackets,
    },
  };
}
