// Pure Warp & Weft Color Sett builder utilities, preset storage helpers, and draft integration.
// Modifies warp/weft colors only and keeps threading, tie-up, and treadling intact by default.

import { resizeDraftState, resizeWarpCount } from './resizeDraft.js';
import { solidHex } from './yarnEffects.js';

export const MIN_DRAFT_SIZE = 4;
export const MAX_DRAFT_SIZE = 600;

export const SETT_REPEAT_MODES = ['exact', 'pivot', 'mirror'];
export const SETT_REPEAT_MODE_LABELS = {
  exact: 'Exact sequence',
  pivot: 'Pivot (tartan)',
  mirror: 'Mirror (double end)',
};

export const SETT_TARGET_AXES = ['both', 'warp', 'weft'];
export const SETT_TARGET_AXIS_LABELS = {
  both: 'Both (Warp & Weft)',
  warp: 'Warp only',
  weft: 'Weft only',
};

export const SETT_APPLY_MODES = [
  'resize',
  'tile',
  'add_start_left',
  'add_start_right',
  'add_top',
  'add_bottom',
];
export const SETT_APPLY_MODE_LABELS = {
  resize: 'Resize draft to match sett',
  tile: 'Tile/repeat sett to match draft',
  add_start_left: 'Add starting on the left-most side of the current draft',
  add_start_right: 'Add starting on the right-most side of the current draft',
  add_top: 'Add to top',
  add_bottom: 'Add to bottom',
};

export const SETT_PRESETS_STORAGE_KEY = 'pfw:sett-presets:v1';

let settEntrySeq = 0;

export function normalizeHexColor(raw) {
  if (raw == null) return null;
  let value = String(raw).trim();
  if (!value) return null;
  if (value.startsWith('#')) value = value.slice(1);
  if (/^[0-9a-fA-F]{3}$/.test(value)) {
    value = value
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return null;
  return `#${value.toLowerCase()}`;
}

export function createSettEntry(overrides = {}) {
  settEntrySeq += 1;
  const id =
    overrides.id ||
    `se_${Date.now().toString(36)}_${settEntrySeq}_${Math.random().toString(36).slice(2, 6)}`;
  const normalized = normalizeHexColor(overrides.color) || '#2d1f3d';
  const rawCount = Math.round(Number(overrides.count));
  const count = Number.isFinite(rawCount) ? Math.min(MAX_DRAFT_SIZE, Math.max(1, rawCount)) : 4;
  return {
    id,
    color: normalized,
    count,
    name: String(overrides.name ?? '').trim(),
  };
}

export function normalizeSettEntries(entries) {
  if (!Array.isArray(entries)) return [];
  const normalized = [];
  entries.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const color = normalizeHexColor(item.color);
    if (!color) return;
    const rawCount = Math.round(Number(item.count));
    const count = Number.isFinite(rawCount) ? Math.min(MAX_DRAFT_SIZE, Math.max(1, rawCount)) : 1;
    normalized.push({
      id: item.id || `se_norm_${idx + 1}`,
      color,
      count,
      name: String(item.name ?? '').trim(),
    });
  });
  return normalized;
}

export function scaleSettEntries(entries, rawFactor) {
  const factor = Number(rawFactor);
  if (!Array.isArray(entries) || entries.length === 0 || !Number.isFinite(factor) || factor <= 0) {
    return {
      entries: Array.isArray(entries) ? entries.map((e) => ({ ...e })) : [],
      factor: 1,
      clampedCount: 0,
      floorHitCount: 0,
    };
  }

  let clampedCount = 0;
  let floorHitCount = 0;
  const scaled = entries.map((entry) => {
    const rawScaled = Math.round(Math.max(1, Number(entry.count) || 1) * factor);
    let nextCount = rawScaled;
    if (nextCount < 1) {
      nextCount = 1;
      floorHitCount += 1;
    } else if (nextCount > MAX_DRAFT_SIZE) {
      nextCount = MAX_DRAFT_SIZE;
      clampedCount += 1;
    }
    return {
      ...entry,
      count: nextCount,
    };
  });

  return {
    entries: scaled,
    factor,
    clampedCount,
    floorHitCount,
  };
}

export function normalizeRepeatMode(mode) {
  return SETT_REPEAT_MODES.includes(mode) ? mode : 'exact';
}

export function normalizeSettConfig(raw) {
  if (!raw || typeof raw !== 'object') {
    return {
      warpSett: [],
      weftSett: [],
      warpMode: 'exact',
      weftMode: 'exact',
      mirrorWeft: true,
      activePresetId: '',
    };
  }
  const warpSett = normalizeSettEntries(raw.warpSett);
  const mirrorWeft = raw.mirrorWeft !== false;
  const weftSett = mirrorWeft
    ? warpSett.map((entry, idx) => ({ ...entry, id: entry.id || `se_w_${idx + 1}` }))
    : normalizeSettEntries(raw.weftSett);
  const warpMode = normalizeRepeatMode(raw.warpMode);
  const weftMode = mirrorWeft ? warpMode : normalizeRepeatMode(raw.weftMode);
  return {
    warpSett,
    weftSett,
    warpMode,
    weftMode,
    mirrorWeft,
    activePresetId: typeof raw.activePresetId === 'string' ? raw.activePresetId : '',
  };
}

export function normalizeSettPreset(raw, fallbackIdx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const warpSett = normalizeSettEntries(raw.warpSett);
  const weftSett = normalizeSettEntries(raw.weftSett);
  if (warpSett.length === 0 && weftSett.length === 0) return null;
  const warpMode = normalizeRepeatMode(raw.warpMode);
  const weftMode = normalizeRepeatMode(raw.weftMode);
  const mirrorWeft = Boolean(raw.mirrorWeft);
  return {
    id: String(raw.id || `sp_${Date.now().toString(36)}_${fallbackIdx + 1}`),
    name: String(raw.name || `Sett Preset ${fallbackIdx + 1}`).trim() || `Sett Preset ${fallbackIdx + 1}`,
    warpSett,
    weftSett: mirrorWeft || weftSett.length === 0 ? warpSett.map((e) => ({ ...e })) : weftSett,
    warpMode,
    weftMode: mirrorWeft ? warpMode : weftMode,
    mirrorWeft,
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

// Traditional tartan sett expansion:
// - exact: repeats the entries in listed order
// - pivot: turns cleanly at the first & last color blocks so repeating never doubles the seam
//   (e.g. [A×4, B×2, C×4] -> [A×4, B×2, C×4, B×2])
// - mirror: reflects the full entry sequence including end blocks
//   (e.g. [A×4, B×2, C×4] -> [A×4, B×2, C×4, C×4, B×2, A×4])
export function getExpandedSettEntries(entries, repeatMode = 'exact') {
  const clean = normalizeSettEntries(entries);
  if (clean.length === 0) return [];
  const mode = normalizeRepeatMode(repeatMode);
  if (mode === 'exact' || clean.length === 1) {
    return clean.map((e) => ({ color: e.color, count: e.count, name: e.name }));
  }
  if (mode === 'pivot') {
    if (clean.length === 2) {
      return clean.map((e) => ({ color: e.color, count: e.count, name: e.name }));
    }
    const middleReversed = clean
      .slice(1, -1)
      .reverse()
      .map((e) => ({ color: e.color, count: e.count, name: e.name }));
    return [...clean.map((e) => ({ color: e.color, count: e.count, name: e.name })), ...middleReversed];
  }
  // mode === 'mirror'
  const reversed = [...clean]
    .reverse()
    .map((e) => ({ color: e.color, count: e.count, name: e.name }));
  return [...clean.map((e) => ({ color: e.color, count: e.count, name: e.name })), ...reversed];
}

export function expandSettSequence(entries, repeatMode = 'exact') {
  const blocks = getExpandedSettEntries(entries, repeatMode);
  const out = [];
  for (const block of blocks) {
    for (let i = 0; i < block.count; i += 1) {
      out.push(block.color);
    }
  }
  return out;
}

export function countSettEntries(entries, repeatMode = 'exact') {
  const clean = normalizeSettEntries(entries);
  const listed = clean.reduce((sum, e) => sum + e.count, 0);
  const expanded = getExpandedSettEntries(clean, repeatMode).reduce((sum, e) => sum + e.count, 0);
  return {
    stripes: clean.length,
    listed,
    expanded,
  };
}

export function formatSettText(entries) {
  return normalizeSettEntries(entries)
    .map((e) => (e.name ? `${e.color} ${e.count} ${e.name}` : `${e.color} ${e.count}`))
    .join(', ');
}

export function formatSettCompact(entries, repeatMode = 'exact') {
  const clean = normalizeSettEntries(entries);
  if (clean.length === 0) return 'No sett entries';
  const modeLabel =
    repeatMode === 'pivot' ? ' · pivot' : repeatMode === 'mirror' ? ' · mirror' : '';
  const body = clean.map((e) => `${e.color} ×${e.count}`).join(', ');
  return `${body}${modeLabel}`;
}

export function formatSettSummary(entries, repeatMode = 'exact') {
  const { stripes, listed, expanded } = countSettEntries(entries, repeatMode);
  if (stripes === 0) return 'No colors yet';
  const mode = normalizeRepeatMode(repeatMode);
  if (mode === 'exact' || expanded === listed) {
    return `${stripes} stripe${stripes === 1 ? '' : 's'} · ${expanded} thread${expanded === 1 ? '' : 's'}`;
  }
  return `${stripes} stripe${stripes === 1 ? '' : 's'} · ${listed} threads/picks → ${expanded} ${mode}`;
}

// Parse Tartan Sett text format:
//   Threadcount: A4 B8 C4
//   Colours: A=101010; B=FFFFFF; C=808080;
function parseTartanSett(text) {
  const entries = [];
  const errors = [];
  const warnings = [];
  const pivotTokens = [];
  const clampedTokens = [];

  // Extract Threadcount: and Colours:/Colors: sections cleanly (order-independent).
  const threadcountMatch = text.match(/Threadcount\s*:\s*([\s\S]*?)(?=\bColou?rs\s*:|$)/i);
  const coloursMatch = text.match(/\bColou?rs\s*:\s*([\s\S]*?)(?=\bThreadcount\s*:|$)/i);

  const colorMap = new Map();
  if (coloursMatch && coloursMatch[1]) {
    const rawColourEntries = coloursMatch[1]
      .split(/[;\r\n]+/)
      .map((item) => item.trim())
      .filter(Boolean);

    rawColourEntries.forEach((rawItem, idx) => {
      const eqIdx = rawItem.indexOf('=');
      if (eqIdx < 0) {
        errors.push(`Colours entry ${idx + 1}: could not parse "${rawItem}" (expected CODE=HEXNAME).`);
        return;
      }
      const code = rawItem.slice(0, eqIdx).trim().toUpperCase();
      const valuePart = rawItem.slice(eqIdx + 1).trim();
      if (!code || !/^[A-Z][A-Z0-9]*$/.test(code)) {
        errors.push(`Colours entry ${idx + 1}: invalid colour code "${rawItem.slice(0, eqIdx).trim()}".`);
        return;
      }

      // Match 6-digit hex first so "101010BLACK" splits accurately; fall back to 3-digit hex.
      let hexRaw = null;
      let labelRaw = '';
      const hex6 = valuePart.match(/^#?([0-9a-fA-F]{6})(.*)$/);
      if (hex6) {
        hexRaw = hex6[1];
        labelRaw = hex6[2].trim();
      } else {
        const hex3 = valuePart.match(/^#?([0-9a-fA-F]{3})(?:\s+(.*)|$)/);
        if (hex3) {
          hexRaw = hex3[1];
          labelRaw = (hex3[2] || '').trim();
        }
      }

      const color = hexRaw ? normalizeHexColor(hexRaw) : null;
      if (!color) {
        errors.push(`Colours entry "${code}": invalid hex value "${valuePart}".`);
        return;
      }
      colorMap.set(code, {
        color,
        name: labelRaw.replace(/\s+/g, ' ').trim(),
      });
    });
  } else {
    errors.push('Missing "Colours:" section (expected entries like A=101010; B=FFFFFF;).');
  }

  if (!threadcountMatch || !threadcountMatch[1] || !threadcountMatch[1].trim()) {
    errors.push('Missing "Threadcount:" line (expected tokens like A4 B8 C4).');
    return { entries, errors, warnings, format: 'tartan_sett', pivotDetected: false };
  }

  const tokens = threadcountMatch[1]
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  tokens.forEach((token) => {
    // Support separator form (e.g. A1/8, B/4) first, then compact form (e.g. A4, B8).
    const sepMatch = token.match(/^([A-Za-z][A-Za-z0-9]*)\s*([/:])\s*(\d+)(\/?)$/);
    const compactMatch = sepMatch ? null : token.match(/^([A-Za-z]+)(\d+)(\/?)$/);

    let codeRaw = '';
    let hasPivotSlash = false;
    let countRaw = '';

    if (sepMatch) {
      codeRaw = sepMatch[1];
      hasPivotSlash = sepMatch[2] === '/' || sepMatch[4] === '/';
      countRaw = sepMatch[3];
    } else if (compactMatch) {
      codeRaw = compactMatch[1];
      hasPivotSlash = compactMatch[3] === '/';
      countRaw = compactMatch[2];
    } else {
      errors.push(`Threadcount token "${token}" could not be parsed (expected e.g. A4 or B/8).`);
      return;
    }

    const code = codeRaw.toUpperCase();
    const parsedCount = parseInt(countRaw, 10);
    if (!Number.isFinite(parsedCount) || parsedCount <= 0) {
      errors.push(`Threadcount token "${token}" has an invalid repeat count.`);
      return;
    }

    if (hasPivotSlash) {
      pivotTokens.push(token);
    }

    const mapped = colorMap.get(code);
    if (!mapped) {
      errors.push(`Missing colour for code "${code}" (from token "${token}").`);
      return;
    }

    let finalCount = parsedCount;
    if (parsedCount > MAX_DRAFT_SIZE) {
      finalCount = MAX_DRAFT_SIZE;
      clampedTokens.push(`${token}→${MAX_DRAFT_SIZE}`);
    }

    entries.push(
      createSettEntry({
        color: mapped.color,
        count: finalCount,
        name: mapped.name || code,
      })
    );
  });

  if (pivotTokens.length > 0) {
    warnings.push(
      `Pivot slash detected on ${pivotTokens.join(', ')}. Numeric counts were imported — consider switching Repeat Mode to "Pivot (tartan)" if the sett is symmetrical.`
    );
  }
  if (clampedTokens.length > 0) {
    warnings.push(
      `Count capped at ${MAX_DRAFT_SIZE} per stripe (${clampedTokens.join(', ')}).`
    );
  }

  return {
    entries,
    errors,
    warnings,
    format: 'tartan_sett',
    pivotDetected: pivotTokens.length > 0,
  };
}

// Parse pasteable/importable sett text.
// Supports both Tartan Sett format (Threadcount: + Colours:/Colors:) and
// hex pairs like:
//   "#2d1f3d 8, #e8b4c8 4"
//   "#5b3a63:6; #b37a9c x 4"
//   "2d1f3d 8 Plum\n#e8b4c8 4 Rose"
//   "#5b3a63, 6"
export function parseSettText(rawText) {
  const text = String(rawText || '').trim();
  if (!text) {
    return {
      entries: [],
      errors: ['Paste hex color pairs or Tartan Sett text (Threadcount: + Colours:).'],
      warnings: [],
      format: 'hex',
      pivotDetected: false,
    };
  }

  const looksLikeTartanSett =
    /\bThreadcount\s*:/i.test(text) ||
    /\bColou?rs\s*:/i.test(text) ||
    /^[A-Za-z][A-Za-z0-9]*\s*=\s*#?[0-9a-fA-F]{3,6}/m.test(text);

  if (looksLikeTartanSett) {
    return parseTartanSett(text);
  }

  // Split by newlines or semicolons first; handle comma-separated pairs vs "hex, count"
  const rawChunks = [];
  const lines = text.split(/[\r\n;]+/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    // Check if the line has commas separating multiple pairs (e.g. "#2d1f3d 8, #e8b4c8 4")
    const commaParts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
    if (commaParts.length === 2 && normalizeHexColor(commaParts[0]) && /^\d+$/.test(commaParts[1])) {
      rawChunks.push(`${commaParts[0]} ${commaParts[1]}`);
    } else if (commaParts.length > 1) {
      // Pair adjacent hex + number tokens if formatted like "#2d1f3d, 8, #e8b4c8, 4"
      for (let i = 0; i < commaParts.length; i += 1) {
        const current = commaParts[i];
        const next = commaParts[i + 1];
        if (next && normalizeHexColor(current) && /^\d+$/.test(next)) {
          rawChunks.push(`${current} ${next}`);
          i += 1;
        } else {
          rawChunks.push(current);
        }
      }
    } else {
      rawChunks.push(trimmed);
    }
  }

  const entries = [];
  const errors = [];
  const warnings = [];
  rawChunks.forEach((chunk, idx) => {
    const match = chunk.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\s*(?:[:xX×/,\t\s]+)\s*(\d+)(?:\s+(.+))?$/);
    if (!match) {
      errors.push(`Line ${idx + 1}: could not parse "${chunk}" (expected "#hex count").`);
      return;
    }
    const color = normalizeHexColor(match[1]);
    const parsedCount = parseInt(match[2], 10);
    if (!color || !Number.isFinite(parsedCount) || parsedCount <= 0) {
      errors.push(`Line ${idx + 1}: invalid color or repeat count in "${chunk}".`);
      return;
    }
    if (parsedCount > MAX_DRAFT_SIZE) {
      warnings.push(`Line ${idx + 1}: count ${parsedCount} capped at ${MAX_DRAFT_SIZE}.`);
    }
    entries.push(
      createSettEntry({
        color,
        count: Math.min(MAX_DRAFT_SIZE, parsedCount),
        name: match[3] ? match[3].trim() : '',
      })
    );
  });

  return { entries, errors, warnings, format: 'hex', pivotDetected: false };
}

// Apply a warp color sequence relative to existing warp colors (right-to-left: index 0 = right-most end).
// - resize: replace warp colors, clamping length to [4, 600]
// - tile: repeat sett to fill current warpEnds
// - add_start_left: keep existing warp colors in place (0..m-1) and append sett on visual LEFT (m..m+k-1)
// - add_start_right: shift existing warp colors LEFT so the new sett starts at visual RIGHT (index 0)
export function applyWarpSequence(
  existingColors,
  settSeq,
  mode = 'resize',
  fallbackColor = '#2d1f3d'
) {
  const safeFallback = normalizeHexColor(fallbackColor) || '#2d1f3d';
  const existing = Array.isArray(existingColors)
    ? existingColors.map((c) => normalizeHexColor(c) || safeFallback)
    : [];
  const sett = Array.isArray(settSeq)
    ? settSeq.map((c) => normalizeHexColor(c) || safeFallback)
    : [];

  if (sett.length === 0) {
    return {
      colors: existing,
      finalLength: existing.length,
      rawLength: 0,
      truncatedCount: 0,
      paddedCount: 0,
      tiledRepeats: 1,
      clampedToMin: false,
      clampedToMax: false,
      addedCount: 0,
    };
  }

  if (mode === 'add_start_left') {
    const combined = [...existing, ...sett];
    const clampedToMax = combined.length > MAX_DRAFT_SIZE;
    const colors = clampedToMax ? combined.slice(0, MAX_DRAFT_SIZE) : combined;
    return {
      colors,
      finalLength: colors.length,
      rawLength: sett.length,
      truncatedCount: clampedToMax ? combined.length - MAX_DRAFT_SIZE : 0,
      paddedCount: 0,
      tiledRepeats: 1,
      clampedToMin: false,
      clampedToMax,
      addedCount: Math.max(0, colors.length - existing.length),
    };
  }

  if (mode === 'add_start_right') {
    const combined = [...sett, ...existing];
    const clampedToMax = combined.length > MAX_DRAFT_SIZE;
    const colors = clampedToMax ? combined.slice(0, MAX_DRAFT_SIZE) : combined;
    return {
      colors,
      finalLength: colors.length,
      rawLength: sett.length,
      truncatedCount: clampedToMax ? combined.length - MAX_DRAFT_SIZE : 0,
      paddedCount: 0,
      tiledRepeats: 1,
      clampedToMin: false,
      clampedToMax,
      addedCount: Math.max(0, colors.length - existing.length),
    };
  }

  return fitSequenceToLength(sett, existing.length, mode, safeFallback);
}

// Apply a weft color sequence relative to existing weft colors (top-to-bottom: index 0 = top pick).
// - resize: replace weft colors, clamping length to [4, 600]
// - tile: repeat sett to fill current weftPicks
// - add_bottom: keep existing weft colors in place (0..m-1) and append sett after last pick
// - add_top: shift existing weft colors DOWN so the new sett starts at index 0 (top)
export function applyWeftSequence(
  existingColors,
  settSeq,
  mode = 'resize',
  fallbackColor = '#e8b4c8'
) {
  const safeFallback = normalizeHexColor(fallbackColor) || '#e8b4c8';
  const existing = Array.isArray(existingColors)
    ? existingColors.map((c) => normalizeHexColor(c) || safeFallback)
    : [];
  const sett = Array.isArray(settSeq)
    ? settSeq.map((c) => normalizeHexColor(c) || safeFallback)
    : [];

  if (sett.length === 0) {
    return {
      colors: existing,
      finalLength: existing.length,
      rawLength: 0,
      truncatedCount: 0,
      paddedCount: 0,
      tiledRepeats: 1,
      clampedToMin: false,
      clampedToMax: false,
      addedCount: 0,
    };
  }

  if (mode === 'add_bottom' || mode === 'add_start_left') {
    const combined = [...existing, ...sett];
    const clampedToMax = combined.length > MAX_DRAFT_SIZE;
    const colors = clampedToMax ? combined.slice(0, MAX_DRAFT_SIZE) : combined;
    return {
      colors,
      finalLength: colors.length,
      rawLength: sett.length,
      truncatedCount: clampedToMax ? combined.length - MAX_DRAFT_SIZE : 0,
      paddedCount: 0,
      tiledRepeats: 1,
      clampedToMin: false,
      clampedToMax,
      addedCount: Math.max(0, colors.length - existing.length),
    };
  }

  if (mode === 'add_top' || mode === 'add_start_right') {
    const combined = [...sett, ...existing];
    const clampedToMax = combined.length > MAX_DRAFT_SIZE;
    const colors = clampedToMax ? combined.slice(0, MAX_DRAFT_SIZE) : combined;
    return {
      colors,
      finalLength: colors.length,
      rawLength: sett.length,
      truncatedCount: clampedToMax ? combined.length - MAX_DRAFT_SIZE : 0,
      paddedCount: 0,
      tiledRepeats: 1,
      clampedToMin: false,
      clampedToMax,
      addedCount: Math.max(0, colors.length - existing.length),
    };
  }

  return fitSequenceToLength(sett, existing.length, mode, safeFallback);
}

export function fitSequenceToLength(
  seq,
  targetLength,
  mode = 'resize',
  fallbackColor = '#2d1f3d'
) {
  const safeFallback = normalizeHexColor(fallbackColor) || '#2d1f3d';
  const cleanSeq = Array.isArray(seq)
    ? seq.map((c) => normalizeHexColor(c) || safeFallback)
    : [];
  const safeTarget = Math.min(MAX_DRAFT_SIZE, Math.max(MIN_DRAFT_SIZE, Math.round(Number(targetLength) || MIN_DRAFT_SIZE)));

  if (cleanSeq.length === 0) {
    return {
      colors: Array(safeTarget).fill(safeFallback),
      finalLength: safeTarget,
      rawLength: 0,
      truncatedCount: 0,
      paddedCount: safeTarget,
      tiledRepeats: 0,
      clampedToMin: false,
      clampedToMax: false,
    };
  }

  const rawLength = cleanSeq.length;

  if (mode === 'resize') {
    const clampedToMin = rawLength < MIN_DRAFT_SIZE;
    const clampedToMax = rawLength > MAX_DRAFT_SIZE;
    const finalLength = Math.min(MAX_DRAFT_SIZE, Math.max(MIN_DRAFT_SIZE, rawLength));
    if (rawLength > MAX_DRAFT_SIZE) {
      return {
        colors: cleanSeq.slice(0, MAX_DRAFT_SIZE),
        finalLength,
        rawLength,
        truncatedCount: rawLength - MAX_DRAFT_SIZE,
        paddedCount: 0,
        tiledRepeats: 1,
        clampedToMin,
        clampedToMax,
      };
    }
    if (rawLength < MIN_DRAFT_SIZE) {
      const colors = Array.from({ length: finalLength }, (_, i) => cleanSeq[i % rawLength]);
      return {
        colors,
        finalLength,
        rawLength,
        truncatedCount: 0,
        paddedCount: finalLength - rawLength,
        tiledRepeats: finalLength / rawLength,
        clampedToMin,
        clampedToMax,
      };
    }
    return {
      colors: [...cleanSeq],
      finalLength,
      rawLength,
      truncatedCount: 0,
      paddedCount: 0,
      tiledRepeats: 1,
      clampedToMin: false,
      clampedToMax: false,
    };
  }

  // Default: 'tile'
  const colors = Array.from({ length: safeTarget }, (_, i) => cleanSeq[i % rawLength]);
  return {
    colors,
    finalLength: safeTarget,
    rawLength,
    truncatedCount: rawLength > safeTarget ? rawLength - safeTarget : 0,
    paddedCount: 0,
    tiledRepeats: safeTarget / rawLength,
    clampedToMin: false,
    clampedToMax: false,
  };
}

function createBlankPatternState(draft, nextEnds, nextPicks, fallbackWarpColor, fallbackWeftColor) {
  const shafts = Math.max(1, Number(draft?.shafts) || 4);
  const treadles = Math.max(1, Number(draft?.treadles) || 6);
  const warpColors = Array.from(
    { length: nextEnds },
    (_, i) => draft?.warpColors?.[i] || fallbackWarpColor
  );
  const weftColors = Array.from(
    { length: nextPicks },
    (_, i) => draft?.weftColors?.[i] || fallbackWeftColor
  );

  return {
    ...draft,
    shafts,
    treadles,
    warpEnds: nextEnds,
    weftPicks: nextPicks,
    threading: Array.from({ length: nextEnds }, () => Array(shafts).fill(false)),
    tieUp: Array.from({ length: treadles }, () => Array(shafts).fill(false)),
    tieUpStates: Array.from({ length: treadles }, () => Array(shafts).fill(0)),
    treadling: Array.from({ length: nextPicks }, () => Array(treadles).fill(false)),
    threadingBrackets: [],
    treadlingBrackets: [],
    warpColors,
    weftColors,
  };
}

export function applySettToDraft(
  draft,
  {
    warpSett = [],
    weftSett = [],
    warpMode = 'exact',
    weftMode = 'exact',
    targetAxis = 'both',
    applyMode = 'resize',
    keepPattern = true,
    fallbackWarpColor = '#2d1f3d',
    fallbackWeftColor = '#e8b4c8',
  } = {}
) {
  const safeAxis = SETT_TARGET_AXES.includes(targetAxis) ? targetAxis : 'both';
  const safeMode = SETT_APPLY_MODES.includes(applyMode) ? applyMode : 'resize';
  const rawWarpSeq = expandSettSequence(warpSett, warpMode);
  const rawWeftSeq = expandSettSequence(weftSett, weftMode);
  const applyWarp = (safeAxis === 'both' || safeAxis === 'warp') && rawWarpSeq.length > 0;
  const applyWeft = (safeAxis === 'both' || safeAxis === 'weft') && rawWeftSeq.length > 0;

  const warpMeta = applyWarp
    ? applyWarpSequence(draft.warpColors, rawWarpSeq, safeMode, fallbackWarpColor)
    : {
        colors: [...draft.warpColors],
        finalLength: draft.warpEnds,
        rawLength: 0,
        truncatedCount: 0,
        paddedCount: 0,
        tiledRepeats: 1,
        clampedToMin: false,
        clampedToMax: false,
        addedCount: 0,
      };

  const weftMeta = applyWeft
    ? applyWeftSequence(draft.weftColors, rawWeftSeq, safeMode, fallbackWeftColor)
    : {
        colors: [...draft.weftColors],
        finalLength: draft.weftPicks,
        rawLength: 0,
        truncatedCount: 0,
        paddedCount: 0,
        tiledRepeats: 1,
        clampedToMin: false,
        clampedToMax: false,
        addedCount: 0,
      };

  const nextEnds = applyWarp ? warpMeta.finalLength : draft.warpEnds;
  const nextPicks = applyWeft ? weftMeta.finalLength : draft.weftPicks;
  const warpEndsChanged = nextEnds !== draft.warpEnds;
  const weftPicksChanged = nextPicks !== draft.weftPicks;

  let nextState;
  if (!keepPattern) {
    // Clear threading, tie-up (including countermarch states), treadling, and brackets cleanly
    // so zero stale 24x24 remnants remain. Untouched axis colors stay preserved.
    nextState = createBlankPatternState(
      draft,
      nextEnds,
      nextPicks,
      fallbackWarpColor,
      fallbackWeftColor
    );
  } else if (warpEndsChanged && !weftPicksChanged) {
    nextState = resizeWarpCount(draft, nextEnds, { defaultWarpColor: fallbackWarpColor });
  } else if (warpEndsChanged || weftPicksChanged) {
    nextState = resizeDraftState(
      draft,
      {
        shafts: draft.shafts,
        treadles: draft.treadles,
        warpEnds: nextEnds,
        weftPicks: nextPicks,
      },
      { defaultWarpColor: fallbackWarpColor, defaultWeftColor: fallbackWeftColor }
    );
  } else {
    nextState = {
      ...draft,
      warpColors: [...draft.warpColors],
      weftColors: [...draft.weftColors],
    };
  }

  nextState = {
    ...nextState,
    warpColors: applyWarp ? warpMeta.colors : nextState.warpColors,
    weftColors: applyWeft ? weftMeta.colors : nextState.weftColors,
  };

  return {
    nextState,
    warpMeta,
    weftMeta,
    warpEndsChanged,
    weftPicksChanged,
    hasWarp: applyWarp,
    hasWeft: applyWeft,
    targetAxis: safeAxis,
    clearedPattern: !keepPattern,
  };
}

// Sample tartan/plaid presets used inside "Try It Out" (/try) — strictly local demo state.
export const DEFAULT_DEMO_SETT_PRESETS = [
  {
    id: 'demo_heritage_plum',
    name: 'Heritage Plum Tartan',
    warpMode: 'pivot',
    weftMode: 'pivot',
    mirrorWeft: true,
    warpSett: [
      { id: 'hp_1', color: '#5b3a63', count: 6, name: 'Plum' },
      { id: 'hp_2', color: '#b37a9c', count: 4, name: 'Mauve' },
      { id: 'hp_3', color: '#e8b4c8', count: 2, name: 'Rose' },
      { id: 'hp_4', color: '#2d1f3d', count: 2, name: 'Aubergine' },
    ],
    weftSett: [
      { id: 'hp_w1', color: '#5b3a63', count: 6, name: 'Plum' },
      { id: 'hp_w2', color: '#b37a9c', count: 4, name: 'Mauve' },
      { id: 'hp_w3', color: '#e8b4c8', count: 2, name: 'Rose' },
      { id: 'hp_w4', color: '#2d1f3d', count: 2, name: 'Aubergine' },
    ],
  },
  {
    id: 'demo_coastal_linen',
    name: 'Coastal Linen Plaid',
    warpMode: 'exact',
    weftMode: 'exact',
    mirrorWeft: true,
    warpSett: [
      { id: 'cl_1', color: '#f7ece1', count: 8, name: 'Natural Cream' },
      { id: 'cl_2', color: '#5d7b8a', count: 2, name: 'Slate Blue' },
      { id: 'cl_3', color: '#f7ece1', count: 2, name: 'Natural Cream' },
      { id: 'cl_4', color: '#2d4a5e', count: 4, name: 'Deep Sea' },
      { id: 'cl_5', color: '#f7ece1', count: 2, name: 'Natural Cream' },
      { id: 'cl_6', color: '#5d7b8a', count: 2, name: 'Slate Blue' },
    ],
    weftSett: [
      { id: 'cl_w1', color: '#f7ece1', count: 8, name: 'Natural Cream' },
      { id: 'cl_w2', color: '#5d7b8a', count: 2, name: 'Slate Blue' },
      { id: 'cl_w3', color: '#f7ece1', count: 2, name: 'Natural Cream' },
      { id: 'cl_w4', color: '#2d4a5e', count: 4, name: 'Deep Sea' },
      { id: 'cl_w5', color: '#f7ece1', count: 2, name: 'Natural Cream' },
      { id: 'cl_w6', color: '#5d7b8a', count: 2, name: 'Slate Blue' },
    ],
  },
  {
    id: 'demo_classic_windowpane',
    name: 'Classic Windowpane',
    warpMode: 'exact',
    weftMode: 'exact',
    mirrorWeft: true,
    warpSett: [
      { id: 'cw_1', color: '#f4efe6', count: 10, name: 'Oatmeal' },
      { id: 'cw_2', color: '#2d1f3d', count: 2, name: 'Ink Plum' },
    ],
    weftSett: [
      { id: 'cw_w1', color: '#f4efe6', count: 10, name: 'Oatmeal' },
      { id: 'cw_w2', color: '#2d1f3d', count: 2, name: 'Ink Plum' },
    ],
  },
];

export function loadSavedSettPresets() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SETT_PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item, idx) => normalizeSettPreset(item, idx))
      .filter(Boolean);
  } catch {
    return [];
  }
}

export function saveSettPresets(presets) {
  if (typeof window === 'undefined') return;
  try {
    const clean = (Array.isArray(presets) ? presets : [])
      .map((item, idx) => normalizeSettPreset(item, idx))
      .filter(Boolean);
    window.localStorage.setItem(SETT_PRESETS_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota/access errors
  }
}

function isAxisUncoloredOrDefault(colors, axisDefaults = []) {
  if (!Array.isArray(colors) || colors.length === 0) return true;
  const normalized = colors.map(
    (c) => normalizeHexColor(c) || normalizeHexColor(solidHex(c, '')) || ''
  );
  if (normalized.every((c) => !c)) return true;
  const first = normalized[0];
  if (!first) return false;
  if (!normalized.every((c) => c === first)) return false;
  return axisDefaults.includes(first);
}

export function isBlankDraftColors({
  warpColors = [],
  weftColors = [],
  fallbackWarpColor = '#2d1f3d',
  fallbackWeftColor = '#e8b4c8',
} = {}) {
  const warpDefaults = Array.from(
    new Set(['#2d1f3d', '#ffffff', normalizeHexColor(fallbackWarpColor)].filter(Boolean))
  );
  const weftDefaults = Array.from(
    new Set(['#e8b4c8', '#ffffff', normalizeHexColor(fallbackWeftColor)].filter(Boolean))
  );
  return (
    isAxisUncoloredOrDefault(warpColors, warpDefaults) &&
    isAxisUncoloredOrDefault(weftColors, weftDefaults)
  );
}

export function runLengthEncodeColors(colors = [], fallbackColor = '#2d1f3d') {
  if (!Array.isArray(colors) || colors.length === 0) return [];
  const safeFallback = normalizeHexColor(fallbackColor) || '#2d1f3d';
  const runs = [];
  for (const raw of colors) {
    const hex =
      normalizeHexColor(raw) ||
      normalizeHexColor(solidHex(raw, '')) ||
      safeFallback;
    const prev = runs[runs.length - 1];
    if (prev && prev.color === hex) {
      prev.count += 1;
    } else {
      runs.push({ color: hex, count: 1 });
    }
  }
  return runs.map((run) =>
    createSettEntry({
      color: run.color,
      count: Math.min(MAX_DRAFT_SIZE, run.count),
    })
  );
}

export function buildDraftInitialSett({
  warpColors = [],
  weftColors = [],
  warpEnds = 24,
  weftPicks = 24,
  fallbackWarpColor = '#2d1f3d',
  fallbackWeftColor = '#e8b4c8',
} = {}) {
  if (isBlankDraftColors({ warpColors, weftColors, fallbackWarpColor, fallbackWeftColor })) {
    const fallbackPreset = DEFAULT_DEMO_SETT_PRESETS[0];
    const warpSett = (fallbackPreset?.warpSett || []).map((entry, idx) =>
      createSettEntry({
        color: entry.color,
        count: entry.count,
        name: entry.name || '',
        id: entry.id ? `${entry.id}_init_${idx}` : undefined,
      })
    );
    const weftSource = fallbackPreset?.weftSett?.length ? fallbackPreset.weftSett : warpSett;
    const weftSett = weftSource.map((entry, idx) =>
      createSettEntry({
        color: entry.color,
        count: entry.count,
        name: entry.name || '',
        id: entry.id ? `${entry.id}_winit_${idx}` : undefined,
      })
    );
    return {
      isBlankFallback: true,
      warpSett,
      weftSett,
      warpMode: normalizeRepeatMode(fallbackPreset?.warpMode || 'pivot'),
      weftMode: normalizeRepeatMode(fallbackPreset?.weftMode || fallbackPreset?.warpMode || 'pivot'),
    };
  }

  const safeEnds = Math.max(1, Math.min(MAX_DRAFT_SIZE, Math.round(Number(warpEnds) || 24)));
  const safePicks = Math.max(1, Math.min(MAX_DRAFT_SIZE, Math.round(Number(weftPicks) || 24)));
  const safeWarp =
    Array.isArray(warpColors) && warpColors.length > 0
      ? warpColors
      : Array(safeEnds).fill(fallbackWarpColor);
  const safeWeft =
    Array.isArray(weftColors) && weftColors.length > 0
      ? weftColors
      : Array(safePicks).fill(fallbackWeftColor);

  return {
    isBlankFallback: false,
    warpSett: runLengthEncodeColors(safeWarp, fallbackWarpColor),
    weftSett: runLengthEncodeColors(safeWeft, fallbackWeftColor),
    warpMode: 'exact',
    weftMode: 'exact',
  };
}

// Resolve a project's colorway note source without mutating the draft.
export function resolveProjectColorway(projectRaw, presets = [], draftSettConfig = null) {
  if (!projectRaw || typeof projectRaw !== 'object') return null;
  const source = projectRaw.sett_source || (projectRaw.sett_preset_id ? 'preset' : 'none');
  if (source === 'none') return null;
  if (source === 'draft') {
    const cfg = normalizeSettConfig(draftSettConfig);
    if (cfg.warpSett.length === 0 && cfg.weftSett.length === 0) {
      return {
        label: 'Draft Sett',
        source: 'draft',
        empty: true,
        warpSett: [],
        weftSett: [],
        warpMode: cfg.warpMode,
        weftMode: cfg.weftMode,
      };
    }
    return {
      label: 'Draft Sett',
      source: 'draft',
      empty: false,
      warpSett: cfg.warpSett,
      weftSett: cfg.weftSett,
      warpMode: cfg.warpMode,
      weftMode: cfg.weftMode,
    };
  }
  const match = (presets || []).find((p) => p.id === projectRaw.sett_preset_id);
  if (!match) return null;
  return {
    label: match.name,
    source: 'preset',
    presetId: match.id,
    empty: false,
    warpSett: match.warpSett,
    weftSett: match.weftSett,
    warpMode: match.warpMode,
    weftMode: match.weftMode,
  };
}
