import { normalizeFoldSide, normalizeTreadleLayers } from '@/lib/drawdown';
import { normalizeCellDisplayMode } from '@/lib/projectMath';

const DEFAULT_WARP_COLOR = '#2d1f3d';
const DEFAULT_WEFT_COLOR = '#e8b4c8';

const LEGACY_PNG_KEYS = [
  'preview_url',
  'preview_png',
  'png_url',
  'png_data_url',
  'image_url',
  'thumbnail_url',
  'preview_image',
  'snapshot_png',
  'preview',
];

function sameToken(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, idx) => v === b[idx]);
  }
  return false;
}

function encodeRle(items) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const out = [];
  let current = items[0];
  let count = 1;
  for (let i = 1; i < items.length; i += 1) {
    if (sameToken(items[i], current)) {
      count += 1;
    } else {
      out.push(count > 1 ? { v: current, c: count } : current);
      current = items[i];
      count = 1;
    }
  }
  out.push(count > 1 ? { v: current, c: count } : current);
  return out;
}

function decodeRle(encoded, expectedLength = 0) {
  const out = [];
  if (Array.isArray(encoded)) {
    for (const token of encoded) {
      if (token && typeof token === 'object' && !Array.isArray(token) && 'v' in token) {
        const count = Math.max(1, Number(token.c) || 1);
        for (let k = 0; k < count; k += 1) {
          out.push(Array.isArray(token.v) ? [...token.v] : token.v);
        }
      } else {
        out.push(Array.isArray(token) ? [...token] : token);
      }
    }
  }
  if (expectedLength > 0 && out.length > expectedLength) {
    return out.slice(0, expectedLength);
  }
  return out;
}

function compactBrackets(list) {
  if (!Array.isArray(list) || list.length === 0) return undefined;
  return list
    .filter((b) => b && Number.isFinite(Number(b.start)) && Number.isFinite(Number(b.end)))
    .map((b, idx) => ({
      s: Math.round(Number(b.start)),
      e: Math.round(Number(b.end)),
      c: Math.max(2, Math.round(Number(b.count) || 2)),
      ...(Number.isFinite(Number(b.order)) ? { o: Number(b.order) } : { o: idx }),
    }));
}

function expandBrackets(list) {
  if (!Array.isArray(list) || list.length === 0) return [];
  return list
    .map((b, idx) => {
      if (!b || typeof b !== 'object') return null;
      if ('start' in b && 'end' in b) {
        return {
          id: b.id || `b-${idx}-${b.start}-${b.end}`,
          start: Number(b.start) || 0,
          end: Number(b.end) || 0,
          count: Math.max(2, Number(b.count) || 2),
          order: Number.isFinite(Number(b.order)) ? Number(b.order) : idx,
        };
      }
      if ('s' in b && 'e' in b) {
        return {
          id: `b-${idx}-${b.s}-${b.e}`,
          start: Number(b.s) || 0,
          end: Number(b.e) || 0,
          count: Math.max(2, Number(b.c) || 2),
          order: Number.isFinite(Number(b.o)) ? Number(b.o) : idx,
        };
      }
      return null;
    })
    .filter(Boolean);
}

export function extractLegacyPreviewUrl(project, snapshot) {
  const candidates = [];
  for (const obj of [project, snapshot]) {
    if (!obj || typeof obj !== 'object') continue;
    for (const key of LEGACY_PNG_KEYS) {
      const val = obj[key];
      if (typeof val === 'string' && val.trim()) {
        candidates.push(val.trim());
      }
    }
  }
  return (
    candidates.find((val) => /^data:image\//i.test(val) || /^https?:\/\//i.test(val) || val.startsWith('/')) ||
    null
  );
}

export function hasDraftGridData(source) {
  if (!source || typeof source !== 'object') return false;
  if (source.compact_draft && typeof source.compact_draft === 'object') {
    const cd = source.compact_draft;
    return Number(cd.we || cd.s || 0) > 0 && (Array.isArray(cd.th) || Array.isArray(cd.tu) || Array.isArray(cd.td));
  }
  const threading = source.threading;
  const tieUp = source.tie_up || source.tieUp;
  const treadling = source.treadling;
  return (
    (Array.isArray(threading) && threading.length > 0) ||
    (Array.isArray(tieUp) && tieUp.length > 0) ||
    (Array.isArray(treadling) && treadling.length > 0)
  );
}

/**
 * Normalize either a compact_draft snapshot or a legacy full draft record
 * into clean grid/display fields ready for Canvas previewing, projectMath,
 * and on-demand PNG download. Returns null if no draft pattern structure exists.
 */
export function expandDraftSnapshot(source) {
  if (!source || typeof source !== 'object') return null;

  const cd = source.compact_draft && typeof source.compact_draft === 'object' ? source.compact_draft : null;
  if (cd) {
    const shafts = Math.max(2, Number(cd.s ?? source.shafts) || 4);
    const treadles = Math.max(2, Number(cd.tr ?? source.treadles) || 6);
    const warpEnds = Math.max(1, Number(cd.we ?? source.warp_ends ?? source.warpEnds) || 24);
    const weftPicks = Math.max(1, Number(cd.wp ?? source.weft_picks ?? source.weftPicks) || 24);

    const decodedThreading = decodeRle(cd.th, warpEnds);
    const threading = Array.from({ length: warpEnds }, (_, endIdx) => {
      const row = Array(shafts).fill(false);
      const val = decodedThreading[endIdx];
      if (Array.isArray(val)) {
        for (const s1 of val) {
          const s = Number(s1) - 1;
          if (s >= 0 && s < shafts) row[s] = true;
        }
      } else {
        const s = Number(val) - 1;
        if (s >= 0 && s < shafts) row[s] = true;
      }
      return row;
    });

    const tieUp = Array.from({ length: treadles }, (_, t) => {
      const row = Array(shafts).fill(false);
      const list = cd.tu?.[t];
      if (Array.isArray(list)) {
        for (const s1 of list) {
          const s = Number(s1) - 1;
          if (s >= 0 && s < shafts) row[s] = true;
        }
      }
      return row;
    });

    const tieUpStates = Array.from({ length: treadles }, (_, t) => {
      const row = Array(shafts).fill(0);
      if (Array.isArray(cd.tus?.[t])) {
        for (const pair of cd.tus[t]) {
          if (!Array.isArray(pair) || pair.length < 2) continue;
          const s = Number(pair[0]) - 1;
          const state = Number(pair[1]);
          if (s >= 0 && s < shafts && (state === 1 || state === 2)) {
            row[s] = state;
          }
        }
      } else {
        for (let s = 0; s < shafts; s += 1) {
          row[s] = tieUp[t][s] ? 1 : 0;
        }
      }
      return row;
    });

    const decodedTreadling = decodeRle(cd.td, weftPicks);
    const treadling = Array.from({ length: weftPicks }, (_, pickIdx) => {
      const row = Array(treadles).fill(false);
      const val = decodedTreadling[pickIdx];
      if (Array.isArray(val)) {
        for (const t1 of val) {
          const t = Number(t1) - 1;
          if (t >= 0 && t < treadles) row[t] = true;
        }
      } else {
        const t = Number(val) - 1;
        if (t >= 0 && t < treadles) row[t] = true;
      }
      return row;
    });

    const decodedWarp = decodeRle(cd.wc, warpEnds);
    const warpColors = Array.from(
      { length: warpEnds },
      (_, e) => decodedWarp[e] || DEFAULT_WARP_COLOR
    );
    const decodedWeft = decodeRle(cd.fc, weftPicks);
    const weftColors = Array.from(
      { length: weftPicks },
      (_, p) => decodedWeft[p] || DEFAULT_WEFT_COLOR
    );

    const treadleLayers = Array.isArray(cd.tl)
      ? Array.from({ length: treadles }, (_, t) => (cd.tl[t] === 1 || cd.tl[t] === 'B' ? 'B' : 'T'))
      : normalizeTreadleLayers(source.treadle_layers || source.treadleLayers, treadles);

    const dsp = cd.d && typeof cd.d === 'object' ? cd.d : {};
    const countermarch = Boolean(dsp.cm ?? source.countermarch);
    const sinkingShaft = countermarch ? false : Boolean(dsp.ss ?? source.sinking_shaft ?? source.sinkingShaft);
    const multipleTreadles = countermarch
      ? false
      : Boolean(dsp.mt ?? source.multiple_treadles ?? source.multipleTreadles);
    const doubleWidth = Boolean(dsp.dw ?? source.double_width ?? source.doubleWidth);
    const foldSide = normalizeFoldSide(
      dsp.fs === 'r' ? 'right' : dsp.fs === 'l' ? 'left' : source.fold_side || source.foldSide
    );
    const cellDisplayMode = normalizeCellDisplayMode(
      dsp.cd === 'n'
        ? 'number'
        : dsp.cd === 'x'
          ? 'x'
          : dsp.cd === 'b'
            ? 'box'
            : source.cell_display_mode || source.cellDisplayMode
    );

    const threadingBrackets = expandBrackets(cd.tb ?? source.threading_brackets ?? source.threadingBrackets);
    const treadlingBrackets = expandBrackets(cd.pb ?? source.treadling_brackets ?? source.treadlingBrackets);

    return {
      ...source,
      shafts,
      treadles,
      warp_ends: warpEnds,
      weft_picks: weftPicks,
      warpEnds,
      weftPicks,
      threading,
      tie_up: tieUp,
      tieUp,
      countermarch_tie_up: tieUpStates,
      tieUpStates,
      treadling,
      warp_colors: warpColors,
      warpColors,
      weft_colors: weftColors,
      weftColors,
      treadle_layers: treadleLayers,
      treadleLayers,
      threading_brackets: threadingBrackets,
      threadingBrackets,
      treadling_brackets: treadlingBrackets,
      treadlingBrackets,
      sinking_shaft: sinkingShaft,
      sinkingShaft,
      countermarch,
      multiple_treadles: multipleTreadles,
      multipleTreadles,
      double_width: doubleWidth,
      doubleWidth,
      fold_side: foldSide,
      foldSide,
      cell_display_mode: cellDisplayMode,
      cellDisplayMode,
      isCompact: true,
    };
  }

  // Legacy full draft or live weaving_drafts row
  const rawThreading = source.threading;
  const rawTieUp = source.tie_up || source.tieUp;
  const rawTreadling = source.treadling;
  if (!Array.isArray(rawThreading) && !Array.isArray(rawTieUp) && !Array.isArray(rawTreadling)) {
    return null;
  }

  const shafts = Math.max(
    2,
    Number(source.shafts) || rawThreading?.[0]?.length || rawTieUp?.[0]?.length || 4
  );
  const treadles = Math.max(
    2,
    Number(source.treadles) || rawTieUp?.length || rawTreadling?.[0]?.length || 6
  );
  const warpEnds = Math.max(
    1,
    Number(source.warp_ends ?? source.warpEnds) || rawThreading?.length || source.warp_colors?.length || 24
  );
  const weftPicks = Math.max(
    1,
    Number(source.weft_picks ?? source.weftPicks) || rawTreadling?.length || source.weft_colors?.length || 24
  );

  const threading = Array.from({ length: warpEnds }, (_, e) =>
    Array.from({ length: shafts }, (_, s) => Boolean(rawThreading?.[e]?.[s]))
  );
  const tieUp = Array.from({ length: treadles }, (_, t) =>
    Array.from({ length: shafts }, (_, s) => Boolean(rawTieUp?.[t]?.[s]))
  );
  const rawStates = source.countermarch_tie_up || source.tieUpStates;
  const tieUpStates = Array.from({ length: treadles }, (_, t) =>
    Array.from({ length: shafts }, (_, s) => {
      const val = Number(rawStates?.[t]?.[s]);
      if (val === 1 || val === 2) return val;
      return tieUp[t][s] ? 1 : 0;
    })
  );
  const treadling = Array.from({ length: weftPicks }, (_, p) =>
    Array.from({ length: treadles }, (_, t) => Boolean(rawTreadling?.[p]?.[t]))
  );
  const rawWarpColors = source.warp_colors || source.warpColors || [];
  const rawWeftColors = source.weft_colors || source.weftColors || [];
  const warpColors = Array.from({ length: warpEnds }, (_, e) => rawWarpColors[e] || DEFAULT_WARP_COLOR);
  const weftColors = Array.from({ length: weftPicks }, (_, p) => rawWeftColors[p] || DEFAULT_WEFT_COLOR);
  const treadleLayers = normalizeTreadleLayers(source.treadle_layers || source.treadleLayers, treadles);

  const countermarch = Boolean(source.countermarch);
  const sinkingShaft = countermarch ? false : Boolean(source.sinking_shaft ?? source.sinkingShaft);
  const multipleTreadles = countermarch
    ? false
    : Boolean(source.multiple_treadles ?? source.multipleTreadles);
  const doubleWidth = Boolean(source.double_width ?? source.doubleWidth);
  const foldSide = normalizeFoldSide(source.fold_side || source.foldSide);
  const cellDisplayMode = normalizeCellDisplayMode(source.cell_display_mode || source.cellDisplayMode);

  const threadingBrackets = expandBrackets(source.threading_brackets || source.threadingBrackets);
  const treadlingBrackets = expandBrackets(source.treadling_brackets || source.treadlingBrackets);

  return {
    ...source,
    shafts,
    treadles,
    warp_ends: warpEnds,
    weft_picks: weftPicks,
    warpEnds,
    weftPicks,
    threading,
    tie_up: tieUp,
    tieUp,
    countermarch_tie_up: tieUpStates,
    tieUpStates,
    treadling,
    warp_colors: warpColors,
    warpColors,
    weft_colors: weftColors,
    weftColors,
    treadle_layers: treadleLayers,
    treadleLayers,
    threading_brackets: threadingBrackets,
    threadingBrackets,
    treadling_brackets: treadlingBrackets,
    treadlingBrackets,
    sinking_shaft: sinkingShaft,
    sinkingShaft,
    countermarch,
    multiple_treadles: multipleTreadles,
    multipleTreadles,
    double_width: doubleWidth,
    doubleWidth,
    fold_side: foldSide,
    foldSide,
    cell_display_mode: cellDisplayMode,
    cellDisplayMode,
    isCompact: false,
  };
}

/**
 * Compress a draft record / legacy draft_snapshot into a compact JSON payload
 * containing project notes metadata + RLE/sparse `compact_draft` matrices,
 * stripping bloated dense matrices and any legacy PNG preview URLs/data URLs.
 */
export function buildCompactDraftSnapshot(draftSource, extras = null) {
  if (!draftSource || typeof draftSource !== 'object') return undefined;

  const expanded = expandDraftSnapshot(draftSource);
  const base = expanded || draftSource;

  const prevExtras =
    draftSource._completed_extras && typeof draftSource._completed_extras === 'object'
      ? draftSource._completed_extras
      : {};
  const mergedExtras =
    extras && typeof extras === 'object'
      ? { ...prevExtras, ...extras }
      : Object.keys(prevExtras).length > 0
        ? prevExtras
        : null;

  let compactDraft;
  if (expanded) {
    const {
      shafts,
      treadles,
      warpEnds,
      weftPicks,
      threading,
      tieUp,
      tieUpStates,
      treadling,
      warpColors,
      weftColors,
      treadleLayers,
      threadingBrackets,
      treadlingBrackets,
      sinkingShaft,
      countermarch,
      multipleTreadles,
      doubleWidth,
      foldSide,
      cellDisplayMode,
    } = expanded;

    const threadingTokens = threading.map((row) => {
      const active = [];
      for (let s = 0; s < shafts; s += 1) {
        if (row?.[s]) active.push(s + 1);
      }
      if (active.length === 0) return 0;
      return active.length === 1 ? active[0] : active;
    });

    const sparseTieUp = Array.from({ length: treadles }, (_, t) => {
      const list = [];
      for (let s = 0; s < shafts; s += 1) {
        if (tieUp?.[t]?.[s]) list.push(s + 1);
      }
      return list;
    });

    let hasNonDefaultCountermarch = countermarch;
    const sparseStates = Array.from({ length: treadles }, (_, t) => {
      const list = [];
      for (let s = 0; s < shafts; s += 1) {
        const val = Number(tieUpStates?.[t]?.[s]);
        if (val === 1 || val === 2) {
          list.push([s + 1, val]);
          if (val === 2) hasNonDefaultCountermarch = true;
        }
      }
      return list;
    });

    const treadlingTokens = treadling.map((row) => {
      const pressed = [];
      for (let t = 0; t < treadles; t += 1) {
        if (row?.[t]) pressed.push(t + 1);
      }
      if (pressed.length === 0) return 0;
      return pressed.length === 1 ? pressed[0] : pressed;
    });

    const hasBottomLayer = treadleLayers.some((v) => v === 'B');
    const packedTb = compactBrackets(threadingBrackets);
    const packedPb = compactBrackets(treadlingBrackets);

    compactDraft = {
      v: 1,
      s: shafts,
      tr: treadles,
      we: warpEnds,
      wp: weftPicks,
      th: encodeRle(threadingTokens),
      tu: sparseTieUp,
      ...(hasNonDefaultCountermarch ? { tus: sparseStates } : {}),
      td: encodeRle(treadlingTokens),
      wc: encodeRle(warpColors),
      fc: encodeRle(weftColors),
      ...(hasBottomLayer ? { tl: treadleLayers.map((v) => (v === 'B' ? 1 : 0)) } : {}),
      ...(packedTb ? { tb: packedTb } : {}),
      ...(packedPb ? { pb: packedPb } : {}),
      d: {
        ss: sinkingShaft ? 1 : 0,
        cm: countermarch ? 1 : 0,
        mt: multipleTreadles ? 1 : 0,
        dw: doubleWidth ? 1 : 0,
        fs: foldSide === 'right' ? 'r' : 'l',
        cd: cellDisplayMode === 'number' ? 'n' : cellDisplayMode === 'x' ? 'x' : 'b',
      },
    };
  } else if (draftSource.compact_draft) {
    compactDraft = draftSource.compact_draft;
  }

  const snapshot = {
    ...(base.id ? { id: base.id } : {}),
    ...(base.draft_id ? { draft_id: base.draft_id } : {}),
    title: base.title || 'Untitled Draft',
    units: base.units || 'in',
    shafts: base.shafts || 4,
    treadles: base.treadles || 6,
    warp_ends: base.warp_ends ?? base.warpEnds ?? 24,
    weft_picks: base.weft_picks ?? base.weftPicks ?? 24,
    notes: base.notes || '',
    sinking_shaft: Boolean(base.sinking_shaft ?? base.sinkingShaft),
    countermarch: Boolean(base.countermarch),
    multiple_treadles: Boolean(base.multiple_treadles ?? base.multipleTreadles) && !Boolean(base.countermarch),
    double_width: Boolean(base.double_width ?? base.doubleWidth),
    fold_side: normalizeFoldSide(base.fold_side || base.foldSide),
    cell_display_mode: normalizeCellDisplayMode(base.cell_display_mode || base.cellDisplayMode),
    epi: base.epi || '',
    ppi: base.ppi || '',
    reed_dpi: base.reed_dpi || '',
    reed_length: base.reed_length ?? null,
    planned_width: base.planned_width || '',
    planned_length: base.planned_length || '',
    fringe: base.fringe ?? null,
    outer_fringe_start: base.outer_fringe_start ?? '',
    outer_fringe_end: base.outer_fringe_end ?? '',
    loom_waste: base.loom_waste || '',
    take_up: base.take_up || '',
    take_up_mode: base.take_up_mode || 'percent',
    threading_repeats: base.threading_repeats || '',
    threading_repeat_mode: base.threading_repeat_mode || 'auto',
    custom_threading_repeat: base.custom_threading_repeat || '',
    non_repeated_warp_ends: base.non_repeated_warp_ends ?? '',
    treadling_repeats: base.treadling_repeats || '',
    treadling_repeat_mode: base.treadling_repeat_mode || 'auto',
    multi_project_enabled: Boolean(base.multi_project_enabled),
    divider_mode: 'fixed',
    divider_length: base.divider_length ?? '',
    ...(Array.isArray(base.warp_projects) && base.warp_projects.length > 0
      ? { warp_projects: base.warp_projects }
      : {}),
    ...(Array.isArray(base.yarn_details) && base.yarn_details.length > 0
      ? { yarn_details: base.yarn_details }
      : {}),
    ...(compactDraft ? { compact_draft: compactDraft } : {}),
    ...(mergedExtras ? { _completed_extras: mergedExtras } : {}),
  };

  for (const key of LEGACY_PNG_KEYS) {
    delete snapshot[key];
  }

  return snapshot;
}
