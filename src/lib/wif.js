/**
 * WIF (Weaving Interchange Format 1.1) import / export.
 * Standard CRLF INI format with [CONTENTS] so a draft opens cleanly across
 * desktop and iOS/iPadOS weaving apps.
 */

import { solidHex, marledColor } from '@/lib/yarnEffects';

const DEFAULT_WARP_COLOR = '#2d1f3d';
const DEFAULT_WEFT_COLOR = '#e8b4c8';

function emptyGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(false));
}

const clampByte = (n) => Math.max(0, Math.min(255, n));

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

// ── Export ─────────────────────────────────────────────────────────────────
export function draftToWif(draft, title, notes) {
  const { shafts, treadles, warpEnds, weftPicks } = draft;
  const cleanTitle = oneLine(title) || 'Untitled Draft';

  // Palette — one entry per distinct yarn colour
  const palette = [];
  const indexOf = new Map();
  const colorIndex = (hex) => {
    const key = String(hex || '').toLowerCase();
    if (!indexOf.has(key)) {
      palette.push(key);
      indexOf.set(key, palette.length);
    }
    return indexOf.get(key);
  };
  const warpColors = draft.warpColors.map((c) => solidHex(c, DEFAULT_WARP_COLOR));
  const weftColors = draft.weftColors.map((c) => solidHex(c, DEFAULT_WEFT_COLOR));
  warpColors.forEach(colorIndex);
  weftColors.forEach(colorIndex);

  // WIF stores one palette index per end, so marled yarn (two colours in one
  // cell) is also recorded as a pair in an extra section and rebuilt on import.
  const marled = [];
  const noteMarled = (side, colors) => {
    colors.forEach((value, i) => {
      const hexes = String(value || '').match(/#[0-9a-fA-F]{3,8}/g);
      if (!hexes || hexes.length < 2) return;
      hexes.forEach(colorIndex);
      marled.push(`${side}${i + 1}=${hexes[0]}|${hexes[1]}`);
    });
  };
  noteMarled('Warp', draft.warpColors);
  noteMarled('Weft', draft.weftColors);

  const L = [];
  L.push('[WIF]');
  L.push('Version=1.1');
  L.push(`Date=${new Date().toISOString().slice(0, 10)}`);
  L.push('Developers=Project Fibre: Weave');
  L.push('Source Program=Project Fibre: Weave');
  L.push('Source Version=1.0');
  L.push(`Title=${cleanTitle}`);

  L.push('');
  L.push('[CONTENTS]');
  L.push('COLOR PALETTE=true');
  L.push('TEXT=true');
  L.push('WEAVING=true');
  L.push('WARP=true');
  L.push('WEFT=true');
  L.push('THREADING=true');
  L.push('TIEUP=true');
  L.push('TREADLING=true');
  L.push('WARP COLORS=true');
  L.push('WEFT COLORS=true');

  L.push('');
  L.push('[WEAVING]');
  L.push('Rising Shed=1');
  L.push(`Shafts=${shafts}`);
  L.push(`Treadles=${treadles}`);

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
  palette.forEach((hex, i) => L.push(`${i + 1}=${hexToRgb(hex).join(',')}`));

  L.push('');
  L.push('[THREADING]');
  draft.threading.forEach((row, e) => {
    const shaft = row.findIndex(Boolean);
    L.push(`${e + 1}=${shaft >= 0 ? shaft + 1 : 0}`);
  });

  L.push('');
  L.push('[TIEUP]');
  draft.tieUp.forEach((row, t) => {
    const list = row.map((on, s) => (on ? s + 1 : null)).filter(Boolean);
    if (list.length) L.push(`${t + 1}=${list.join(',')}`);
  });

  L.push('');
  L.push('[TREADLING]');
  draft.treadling.forEach((row, p) => {
    // A pick may press several peddles, so every treadle is written out.
    const list = row.map((on, t) => (on ? t + 1 : null)).filter(Boolean);
    L.push(`${p + 1}=${list.length ? list.join(',') : 0}`);
  });

  L.push('');
  L.push('[WARP COLORS]');
  warpColors.forEach((hex, e) => {
    L.push(`${e + 1}=${indexOf.get(String(hex).toLowerCase()) || 0}`);
  });

  L.push('');
  L.push('[WEFT COLORS]');
  weftColors.forEach((hex, p) => {
    L.push(`${p + 1}=${indexOf.get(String(hex).toLowerCase()) || 0}`);
  });

  if (marled.length) {
    L.push('');
    L.push('[CROSSWEAVE MARLED]');
    marled.forEach((line) => L.push(line));
  }

  L.push('');
  L.push('[TEXT]');
  L.push(`Title=${cleanTitle}`);
  L.push(`Notes=${oneLine(notes)}`);

  // Standard WIF 1.1 requires CRLF line endings
  return L.join('\r\n') + '\r\n';
}

// ── Import ─────────────────────────────────────────────────────────────────
export function wifToDraft(text) {
  const sections = {};
  let current = null;

  String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/).forEach((raw) => {
    const line = raw.trim();
    if (!line || line.startsWith(';') || line.startsWith('#')) return;
    const header = line.match(/^\[(.+)\]$/);
    if (header) {
      current = header[1].toUpperCase();
      sections[current] = sections[current] || {};
      return;
    }
    if (!current) return;
    const eq = line.indexOf('=');
    if (eq < 1) return;
    sections[current][line.slice(0, eq).trim().toLowerCase()] = line.slice(eq + 1).trim();
  });

  const pickSection = (name) => sections[name] || {};
  const weaving = pickSection('WEAVING');
  const warpSec = pickSection('WARP');
  const weftSec = pickSection('WEFT');
  const textSec = pickSection('TEXT');
  const meta = pickSection('WIF');

  const shafts = Math.max(1, toInt(weaving.shafts, 4));
  const treadles = Math.max(1, toInt(weaving.treadles, 4));
  const warpEnds = Math.max(1, toInt(warpSec.threads, 24));
  const weftPicks = Math.max(1, toInt(weftSec.threads ?? weftSec.picks, 24));
  const sinking = weaving['rising shed'] === '0' || /sink/i.test(weaving.shedding || '');

  const parseList = (value, max) => String(value)
    .split(/[,\s]+/)
    .map((s) => toInt(s, 0))
    .filter((n) => n >= 1 && n <= max);

  // Colour palette (1-based indices)
  const palette = {};
  const paletteSec = pickSection('COLOR PALETTE');
  const range = String(paletteSec.range || '').split(/[,\s]+/).map((n) => toInt(n, 255));
  const unitScale = range.length > 1 && range[1] <= 1; // some programs use 0..1 components
  Object.entries(paletteSec).forEach(([key, value]) => {
    const index = toInt(key, 0);
    if (!index) return;
    const parts = value.split(/[,\s]+/).map((n) => toInt(n, 0));
    if (parts.length < 3) return;
    const rgb = (unitScale ? parts.map((n) => Math.round(n * 255)) : parts).map(clampByte);
    palette[index] = rgbToHex(rgb[0], rgb[1], rgb[2]);
  });

  const threading = emptyGrid(warpEnds, shafts);
  Object.entries(pickSection('THREADING')).forEach(([key, value]) => {
    const end = toInt(key, 0);
    if (end < 1 || end > warpEnds) return;
    parseList(value, shafts).forEach((shaft) => { threading[end - 1][shaft - 1] = true; });
  });

  const tieUp = emptyGrid(treadles, shafts);
  Object.entries(pickSection('TIEUP')).forEach(([key, value]) => {
    const treadle = toInt(key, 0);
    if (treadle < 1 || treadle > treadles) return;
    parseList(value, shafts).forEach((shaft) => { tieUp[treadle - 1][shaft - 1] = true; });
  });
  if (sinking) {
    for (let t = 0; t < treadles; t++) {
      for (let s = 0; s < shafts; s++) tieUp[t][s] = !tieUp[t][s];
    }
  }

  const treadling = emptyGrid(weftPicks, treadles);
  Object.entries(pickSection('TREADLING')).forEach(([key, value]) => {
    const pick = toInt(key, 0);
    if (pick < 1 || pick > weftPicks) return;
    parseList(value, treadles).forEach((treadle) => { treadling[pick - 1][treadle - 1] = true; });
  });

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

  // Rebuild marled yarn from the pairs this app writes on export.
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

  // A file that presses several peddles on a pick needs the multi-treadle mode on.
  const multipleTreadles = treadling.some((row) => row.filter(Boolean).length > 1);

  return {
    title: textSec.title || meta.title || 'Imported Draft',
    notes: textSec.notes || '',
    multipleTreadles,
    state: {
      shafts,
      treadles,
      warpEnds,
      weftPicks,
      threading,
      tieUp,
      treadling,
      warpColors: applyMarled(readColors('WARP COLORS', warpEnds, DEFAULT_WARP_COLOR), 'warp'),
      weftColors: applyMarled(readColors('WEFT COLORS', weftPicks, DEFAULT_WEFT_COLOR), 'weft'),
    },
  };
}
