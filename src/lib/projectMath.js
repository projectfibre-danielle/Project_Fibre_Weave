// Project maths shared by the notes panel, the companions and the exports.
// Everything here is derived from what the weaver entered, so nothing is stored.

const num = (value) => {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : null;
};

export const LENGTH_UNITS = ['in', 'cm'];
export const TAKE_UP_MODES = ['percent', 'in', 'cm'];
export const CELL_DISPLAY_MODES = ['box', 'number', 'x'];

export function normalizeCellDisplayMode(value) {
  if (value === 'number' || value === 'x') return value;
  return 'box';
}
export const METERS_PER_YARD = 0.9144;
export const CM_PER_INCH = 2.54;
export const INCHES_PER_YARD = 36;
export const CM_PER_METER = 100;

export const unitLabel = (units) => (units === 'cm' ? 'cm' : 'in');

export function roundMeters(meters) {
  const n = num(meters);
  if (n === null) return null;
  return Math.round(n * 100) / 100;
}

export function formatMeters(meters) {
  const n = roundMeters(meters);
  if (n === null) return '';
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function splitSubUnits(baseValue, units = 'in') {
  const n = num(baseValue);
  if (n === null || n < 0) return null;
  const totalBase = Math.round(n);
  const divisor = units === 'cm' ? CM_PER_METER : INCHES_PER_YARD;
  const major = Math.floor(totalBase / divisor);
  const minor = totalBase % divisor;
  return { totalBase, major, minor, divisor };
}

// Project lengths are stored in whichever unit the project uses, so convert as needed.
export function convertLength(value, from = 'in', to = 'in') {
  const n = num(value);
  if (n === null) return null;
  if (from === to) return n;
  return from === 'cm' ? n / CM_PER_INCH : n * CM_PER_INCH;
}

export const toInches = (value, units = 'in') => convertLength(value, units, 'in');
export const toCm = (value, units = 'in') => convertLength(value, units, 'cm');

export function formatLength(value, units = 'in', digits = 1) {
  const n = num(value);
  if (n === null) return '';
  return `${n.toFixed(digits)} ${unitLabel(units)}`;
}

export function resolveStartEndFringe(source = {}) {
  const rawStart = source?.outer_fringe_start ?? source?.start_fringe;
  const rawEnd = source?.outer_fringe_end ?? source?.end_fringe;
  const hasExplicitStart = rawStart !== '' && rawStart != null;
  const hasExplicitEnd = rawEnd !== '' && rawEnd != null;
  const hasAnyExplicit = hasExplicitStart || hasExplicitEnd;
  const legacyFringe = Math.max(0, num(source?.fringe) || 0);
  const startFringe = Math.max(0, hasAnyExplicit ? (num(rawStart) || 0) : legacyFringe);
  const endFringe = Math.max(0, hasAnyExplicit ? (num(rawEnd) || 0) : legacyFringe);
  return {
    startFringe,
    endFringe,
    fringeTotal: startFringe + endFringe,
    hasExplicit: hasAnyExplicit,
  };
}

export function resolveFixedGapLength(source = {}) {
  const mode = source?.divider_mode;
  const base = Math.max(0, num(source?.divider_length) || 0);
  if (mode === 'none') return 0;
  if (mode === 'cut_fringe') return base * 2;
  if (mode === 'custom') {
    const rawMultiplier = num(source?.divider_multiplier);
    const mult = Math.max(0, rawMultiplier !== null ? rawMultiplier : 2);
    return base * mult;
  }
  return base;
}

export function migrateLegacyProjectNotes(raw = {}) {
  if (!raw || typeof raw !== 'object') return raw;
  const next = { ...raw };

  const hasExplicitStart = next.outer_fringe_start !== '' && next.outer_fringe_start != null;
  const hasExplicitEnd = next.outer_fringe_end !== '' && next.outer_fringe_end != null;
  const hasLegacyFringe = next.fringe !== '' && next.fringe != null;
  if (!hasExplicitStart && !hasExplicitEnd && hasLegacyFringe) {
    next.outer_fringe_start = String(next.fringe);
    next.outer_fringe_end = String(next.fringe);
  }
  if ('fringe' in next) {
    next.fringe = '';
  }

  const legacyMode = next.divider_mode;
  if (legacyMode === 'none') {
    next.divider_mode = 'fixed';
    next.divider_length = '0';
  } else if (legacyMode === 'cut_fringe' || legacyMode === 'custom') {
    const resolvedGap = resolveFixedGapLength(next);
    next.divider_mode = 'fixed';
    next.divider_length =
      next.divider_length !== '' && next.divider_length != null
        ? String(Math.round(resolvedGap * 1000) / 1000)
        : '';
  } else {
    next.divider_mode = 'fixed';
  }
  delete next.divider_multiplier;
  if ('cell_display_mode' in next) {
    next.cell_display_mode = normalizeCellDisplayMode(next.cell_display_mode);
  }

  return next;
}

// Needed Finished Length plus Start fringe plus End fringe plus loom waste, plus take up applied to woven length + waste.
export function lengthNeeded({
  plannedLength,
  startFringe,
  endFringe,
  fringe,
  loomWaste,
  takeUp,
  takeUpMode = 'percent',
  units = 'in',
}) {
  const woven = num(plannedLength);
  if (woven === null || woven <= 0) return null;
  const waste = num(loomWaste) || 0;
  const { startFringe: resolvedStart, endFringe: resolvedEnd, fringeTotal } =
    resolveStartEndFringe({
      outer_fringe_start: startFringe,
      outer_fringe_end: endFringe,
      fringe,
    });
  const base = woven + waste;
  const entered = num(takeUp) || 0;
  // A percentage grows with the length; a fixed take up is entered in inches or cm.
  const takeUpAmount = takeUpMode === 'percent'
    ? base * (entered / 100)
    : (convertLength(entered, takeUpMode, units) || 0);
  const total = base + takeUpAmount + fringeTotal;
  const wovenWithTakeUp = woven + takeUpAmount;
  return {
    units,
    value: total,
    inches: toInches(total, units),
    cm: toCm(total, units),
    woven,
    startFringe: resolvedStart,
    endFringe: resolvedEnd,
    fringeEach: resolvedStart,
    fringeTotal,
    waste,
    takeUp: takeUpAmount,
    wovenWithTakeUp,
    wovenWithTakeUpInches: toInches(wovenWithTakeUp, units),
    wovenWithTakeUpCm: toCm(wovenWithTakeUp, units),
  };
}

// Total Picks = (treadling row count) * (treadling repeats)
export function totalPicksNeeded({ weftPicks, treadlingRepeats }) {
  const picks = num(weftPicks);
  const repeats = num(treadlingRepeats);
  if (!picks || picks <= 0 || !repeats || repeats <= 0) return null;
  return Math.round(picks * repeats);
}

// How many times the treadling repeats to weave the woven length plus its take up.
// Loom waste and fringe are not woven, so they stay out of the pick count.
export function treadlingRepeats({ ppi, lengthValue, lengthInches, weftPicks }) {
  const picksPerUnit = num(ppi);
  const length = num(lengthValue ?? lengthInches);
  const picks = num(weftPicks);
  if (!picksPerUnit || picksPerUnit <= 0 || !length || length <= 0 || !picks || picks <= 0) return null;
  return Math.max(1, Math.ceil((picksPerUnit * length) / picks));
}

// The same repeat count kept as whole repeats plus the part of one more repeat
// the weaver still needs: 2.5 repeats reads as { full: 2, partial: 0.5 }.
export function treadlingRepeatParts({ ppi, lengthValue, lengthInches, weftPicks }) {
  const picksPerUnit = num(ppi);
  const length = num(lengthValue ?? lengthInches);
  const picks = num(weftPicks);
  if (!picksPerUnit || picksPerUnit <= 0 || !length || length <= 0 || !picks || picks <= 0) return null;
  const total = (picksPerUnit * length) / picks;
  const full = Math.floor(total);
  return { total, full, partial: total - full };
}

// The repeats the project uses: worked out from PPI/PPC and the woven length plus take up,
// or the count the weaver set by hand.
export function treadlingRepeatPlan({ ppi, lengthValue, lengthInches, weftPicks, customCount, mode = 'auto' }) {
  if (mode !== 'custom') return treadlingRepeatParts({ ppi, lengthValue, lengthInches, weftPicks });
  const total = num(customCount);
  if (!total || total <= 0) return null;
  const full = Math.floor(total);
  return { total, full, partial: total - full };
}

export const DIVIDER_MODES = ['fixed'];

export const DIVIDER_MODE_LABELS = {
  fixed: 'Fixed gap length between projects',
};

let projectSeq = 0;
export function createWarpProject(overrides = {}) {
  projectSeq += 1;
  const id = overrides.id || `wp_${Date.now().toString(36)}_${projectSeq}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    name: '',
    quantity: '1',
    ppi: '',
    planned_length: '',
    take_up: '',
    take_up_mode: 'percent',
    treadling_repeat_mode: 'auto',
    treadling_repeats: '',
    notes: '',
    sett_source: 'none',
    sett_preset_id: '',
    colorway_notes: '',
    ...overrides,
  };
}

export function normalizeWarpProjects(rawProjects) {
  if (!Array.isArray(rawProjects)) return [];
  return rawProjects
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) =>
      createWarpProject({
        ...item,
        id: item.id || `wp_legacy_${idx + 1}`,
        name: String(item.name ?? ''),
        quantity: String(item.quantity ?? '1'),
        ppi: item.ppi != null ? String(item.ppi) : '',
        planned_length: item.planned_length != null ? String(item.planned_length) : '',
        take_up: item.take_up != null ? String(item.take_up) : '',
        take_up_mode: TAKE_UP_MODES.includes(item.take_up_mode) ? item.take_up_mode : 'percent',
        treadling_repeat_mode: item.treadling_repeat_mode === 'custom' ? 'custom' : 'auto',
        treadling_repeats: item.treadling_repeats != null ? String(item.treadling_repeats) : '',
        notes: String(item.notes ?? ''),
        sett_source: ['draft', 'preset', 'none'].includes(item.sett_source)
          ? item.sett_source
          : (item.sett_preset_id ? 'preset' : 'none'),
        sett_preset_id: item.sett_preset_id != null ? String(item.sett_preset_id) : '',
        colorway_notes: String(item.colorway_notes ?? ''),
      })
    );
}

// Compute roll-up warp length, spacing, per-project repeats/picks, and breakdown
// for a warp carrying multiple projects (possibly with quantities and PPI overrides).
export function computeMultiProjectPlan({
  projectNotes = {},
  weftPicks = 0,
  units: unitsOverride,
} = {}) {
  const units = unitsOverride || projectNotes.units || 'in';
  const defaultPpi = num(projectNotes.ppi);
  const defaultTakeUp = num(projectNotes.take_up) ?? 0;
  const defaultTakeUpMode = TAKE_UP_MODES.includes(projectNotes.take_up_mode)
    ? projectNotes.take_up_mode
    : 'percent';
  const waste = Math.max(0, num(projectNotes.loom_waste) || 0);

  // Start fringe & End fringe fall back cleanly to legacy `fringe` only when both are unset.
  const {
    startFringe: outerStart,
    endFringe: outerEnd,
    fringeTotal: outerFringeTotal,
  } = resolveStartEndFringe(projectNotes);

  // Strictly fixed gap between items: (N - 1) * fixedGapLength (0 at start and end of warp).
  const fixedGapLength = resolveFixedGapLength(projectNotes);
  const dividerPerSeam = fixedGapLength;

  const rawList = Array.isArray(projectNotes.warp_projects) ? projectNotes.warp_projects : [];
  const projects = rawList.map((raw, index) => {
    const qtyRaw = Math.round(num(raw.quantity) ?? 1);
    const quantity = Math.max(1, Number.isFinite(qtyRaw) ? qtyRaw : 1);
    const wovenPerPiece = Math.max(0, num(raw.planned_length) || 0);
    const hasLength = wovenPerPiece > 0;

    const hasTakeUpOverride = raw.take_up !== '' && raw.take_up != null;
    const takeUpMode = hasTakeUpOverride
      ? (TAKE_UP_MODES.includes(raw.take_up_mode) ? raw.take_up_mode : 'percent')
      : defaultTakeUpMode;
    const takeUpEntered = hasTakeUpOverride ? (num(raw.take_up) || 0) : defaultTakeUp;
    const takeUpPerPiece = hasLength
      ? (takeUpMode === 'percent'
          ? wovenPerPiece * (takeUpEntered / 100)
          : (convertLength(takeUpEntered, takeUpMode, units) || 0))
      : 0;
    const wovenWithTakeUpPerPiece = wovenPerPiece + takeUpPerPiece;

    const hasPpiOverride = raw.ppi !== '' && raw.ppi != null && num(raw.ppi) > 0;
    const effectivePpi = hasPpiOverride ? num(raw.ppi) : (defaultPpi && defaultPpi > 0 ? defaultPpi : null);

    const repeatMode = raw.treadling_repeat_mode === 'custom' ? 'custom' : 'auto';
    const treadling = treadlingRepeatPlan({
      ppi: effectivePpi,
      lengthValue: hasLength ? wovenWithTakeUpPerPiece : null,
      lengthInches: hasLength ? toInches(wovenWithTakeUpPerPiece, units) : null,
      weftPicks,
      customCount: raw.treadling_repeats,
      mode: repeatMode,
    });
    const picksPerPiece = totalPicksNeeded({
      weftPicks,
      treadlingRepeats: treadling?.total,
    });
    const totalPicks = picksPerPiece
      ? picksPerPiece * quantity
      : (effectivePpi && hasLength ? Math.round(effectivePpi * wovenWithTakeUpPerPiece * quantity) : null);

    const totalWoven = wovenPerPiece * quantity;
    const totalTakeUp = takeUpPerPiece * quantity;
    const totalWovenWithTakeUp = wovenWithTakeUpPerPiece * quantity;
    const internalSeams = Math.max(0, quantity - 1);
    const internalDividerTotal = internalSeams * fixedGapLength;

    return {
      index,
      id: raw.id || `wp_${index + 1}`,
      name: String(raw.name || '').trim() || `Project ${index + 1}`,
      rawName: String(raw.name || ''),
      quantity,
      hasLength,
      wovenPerPiece,
      takeUpMode,
      takeUpEntered,
      hasTakeUpOverride,
      takeUpPerPiece,
      wovenWithTakeUpPerPiece,
      totalWoven,
      totalTakeUp,
      totalWovenWithTakeUp,
      effectivePpi,
      isPpiOverride: hasPpiOverride,
      repeatMode,
      customRepeats: raw.treadling_repeats || '',
      treadling,
      picksPerPiece,
      totalPicks,
      internalSeams,
      internalDividerTotal,
      spaceBefore: index === 0 ? outerStart : fixedGapLength,
      spaceAfter: index === rawList.length - 1 ? outerEnd : fixedGapLength,
      notes: String(raw.notes || ''),
      raw,
    };
  });

  const totalPieces = projects.reduce((sum, p) => sum + p.quantity, 0);
  const seamCount = Math.max(0, totalPieces - 1);
  const dividerTotal = seamCount * fixedGapLength;
  const totalWoven = projects.reduce((sum, p) => sum + p.totalWoven, 0);
  const totalTakeUp = projects.reduce((sum, p) => sum + p.totalTakeUp, 0);
  const totalWovenWithTakeUp = projects.reduce((sum, p) => sum + p.totalWovenWithTakeUp, 0);
  const totalWarpLength = totalWovenWithTakeUp + dividerTotal + outerFringeTotal + waste;
  const grandTotalPicks = projects.reduce((sum, p) => sum + (p.totalPicks || 0), 0);
  const hasAnyLength = projects.some((p) => p.hasLength);
  const hasAnyPicks = projects.some((p) => p.totalPicks && p.totalPicks > 0);

  const lengthInfo = hasAnyLength && totalWarpLength > 0
    ? {
        units,
        value: totalWarpLength,
        inches: toInches(totalWarpLength, units),
        cm: toCm(totalWarpLength, units),
        woven: totalWoven,
        startFringe: outerStart,
        endFringe: outerEnd,
        fringeEach: outerStart,
        fringeTotal: outerFringeTotal,
        outerStart,
        outerEnd,
        fixedGapLength,
        gapCount: seamCount,
        dividerTotal,
        waste,
        takeUp: totalTakeUp,
        wovenWithTakeUp: totalWovenWithTakeUp,
        wovenWithTakeUpInches: toInches(totalWovenWithTakeUp, units),
        wovenWithTakeUpCm: toCm(totalWovenWithTakeUp, units),
      }
    : null;

  return {
    units,
    projects,
    projectCount: projects.length,
    totalPieces,
    seamCount,
    gapCount: seamCount,
    outerStart,
    outerEnd,
    outerFringeTotal,
    dividerMode: 'fixed',
    fixedGapLength,
    dividerBase: fixedGapLength,
    dividerPerSeam,
    dividerTotal,
    waste,
    totalWoven,
    totalTakeUp,
    totalWovenWithTakeUp,
    totalWarpLength: hasAnyLength ? totalWarpLength : 0,
    grandTotalPicks: hasAnyPicks ? grandTotalPicks : null,
    hasAnyLength,
    lengthInfo,
  };
}

export const FIBERS = ['wool', 'alpaca', 'mohair', 'silk', 'cotton', 'linen', 'hemp', 'bamboo', 'synthetic', 'blend', 'other'];
export const CONSTRUCTIONS = ['single', '2-ply', '3-ply', '4-ply', 'cable'];

const PLIES = {
  single: 1, '2-ply': 2, '3-ply': 3, '4-ply': 4, cable: 4,
  // Older drafts stored a spinning style instead of a ply count.
  worsted: 2, woolen: 2, boucle: 2, other: 2,
};

// One worsted count of wool is 560 yards to the pound; the other fibres give a little more or less.
const WORSTED_YARDS = 560;
const FIBER_YIELD = {
  wool: 1, alpaca: 0.95, mohair: 0.9, silk: 1.15, cotton: 0.85, linen: 0.8,
  hemp: 0.85, bamboo: 0.9, synthetic: 1, blend: 1, other: 1,
};

export const GRAMS_PER_POUND = 453.59237;

// A worsted single count from wraps per inch, calibrated so 40 WPI wool is a 2/16.
export function yarnCount({ wpi }) {
  const wraps = num(wpi);
  if (!wraps || wraps <= 0) return null;
  return Math.round(((wraps / 10) ** 2) * 10) / 10;
}

// The yarn's count, its ply label and how far a pound of it reaches.
export function yarnSpec({ wpi, fiber = 'other', construction = '2-ply' }) {
  const count = yarnCount({ wpi });
  if (!count) return null;
  const plies = PLIES[construction] || 2;
  const yardsPerPound = (count / plies) * WORSTED_YARDS * (FIBER_YIELD[fiber] ?? 1);
  if (!yardsPerPound) return null;
  return {
    count,
    plies,
    label: `${plies}/${Math.max(1, Math.round(count))}`,
    yardsPerPound,
    gramsPerYard: GRAMS_PER_POUND / yardsPerPound,
  };
}

export const gramsFor = (yards, spec) => (yards && spec ? yards * spec.gramsPerYard : null);

// Exact stash ratio: Yards per Gram = stash_yards / stash_grams
export function stashYardsPerGram(stashSource) {
  if (!stashSource) return null;
  const yards = num(stashSource.yards ?? stashSource.stash_yards);
  const grams = num(stashSource.grams ?? stashSource.stash_grams);
  if (!yards || yards <= 0 || !grams || grams <= 0) return null;
  return yards / grams;
}

// Exact metric stash ratio: Meters per Gram = (stash_yards * 0.9144) / stash_grams
export function stashMetersPerGram(stashSource) {
  const ypg = stashYardsPerGram(stashSource);
  return ypg ? ypg * METERS_PER_YARD : null;
}

// Grams Needed = Yards Needed / (stash_yards / stash_grams)
export function stashGramsNeeded(yardsNeeded, stashSource) {
  const yards = num(yardsNeeded);
  const ypg = stashYardsPerGram(stashSource);
  if (yards === null || yards <= 0 || !ypg) return null;
  return yards / ypg;
}

function dimensionChange(beforeValue, afterValue) {
  const before = num(beforeValue);
  const after = num(afterValue);
  if (!before || before <= 0 || after === null || after < 0) return null;
  const retainedPct = (after / before) * 100;
  const lossPct = ((before - after) / before) * 100;
  return {
    before,
    after,
    retainedPct,
    lossPct,
  };
}

// Separate off-the-loom relaxation (Take-up: On-Loom -> Off-the-Loom)
// from wet-finishing shrinkage (Off-the-Loom -> Wet Finished).
export function wetFinishingMetrics({
  weavingWidth,
  offLoomWidth,
  widthAfterWetFinishing,
  totalPicks,
  ppi,
  offLoomLength,
  lengthAfterWetFinishing,
}) {
  const rawWidth = num(weavingWidth);
  const onLoomWidth = rawWidth && rawWidth > 0 ? rawWidth : null;

  const picksTotal = num(totalPicks);
  const picksPerUnit = num(ppi);
  const onLoomLength =
    picksTotal && picksTotal > 0 && picksPerUnit && picksPerUnit > 0
      ? picksTotal / picksPerUnit
      : null;

  const rawOffW = num(offLoomWidth);
  const offW = rawOffW !== null && rawOffW >= 0 ? rawOffW : null;
  const rawOffL = num(offLoomLength);
  const offL = rawOffL !== null && rawOffL >= 0 ? rawOffL : null;

  // Take-up (%): ((On-Loom - Off-the-Loom) / On-Loom) * 100
  const widthTakeUp = dimensionChange(onLoomWidth, offW);
  const lengthTakeUp = dimensionChange(onLoomLength, offL);

  // Wet-finishing shrinkage (%): ((Off-the-Loom - Wet Finished) / Off-the-Loom) * 100
  const widthShrinkage = dimensionChange(offW, widthAfterWetFinishing);
  const lengthShrinkage = dimensionChange(offL, lengthAfterWetFinishing);

  // Combined total change (On-Loom -> Wet Finished) for reference & legacy projects without off-loom values
  const totalWidthLoss = dimensionChange(onLoomWidth, widthAfterWetFinishing);
  const totalLengthLoss = dimensionChange(onLoomLength, lengthAfterWetFinishing);

  return {
    onLoomWidth,
    onLoomLength,
    offLoomWidth: offW,
    offLoomLength: offL,
    takeUp: {
      width: widthTakeUp,
      length: lengthTakeUp,
      onLoomWidth,
      onLoomLength,
    },
    wetShrinkage: {
      width: widthShrinkage,
      length: lengthShrinkage,
    },
    totalLoss: {
      width: totalWidthLoss,
      length: totalLengthLoss,
    },
  };
}

const swatchOf = (value) => {
  const match = String(value || '').match(/#[0-9a-fA-F]{3,8}/);
  return match ? match[0] : '#2d1f3d';
};

// One row per distinct color, with the yardage (in) or meterage (cm) that color needs in the warp and the weft.
export function yarnUsage({
  warpColors = [], weftColors = [], epi, ppi, plannedWidth, units = 'in',
  lengthNeededInches, wovenLengthInches, lengthNeededCm, wovenLengthCm,
  threadingRepeats, treadlingRepeats: repeatCount,
  totalWarpEnds, threadingRepeatMode = 'auto', expandedWarpColors = null,
  totalPicksOverride = null,
}) {
  const effectiveWarpColors =
    Array.isArray(expandedWarpColors) && expandedWarpColors.length > 0
      ? expandedWarpColors
      : warpColors;

  const warpCounts = new Map();
  effectiveWarpColors.forEach((color) => {
    const key = swatchOf(color);
    warpCounts.set(key, (warpCounts.get(key) || 0) + 1);
  });
  // Ensure any color present on the draft grid still appears even if expanded list omitted it.
  warpColors.forEach((color) => {
    const key = swatchOf(color);
    if (!warpCounts.has(key)) warpCounts.set(key, 0);
  });

  const weftCounts = new Map();
  weftColors.forEach((color) => {
    const key = swatchOf(color);
    weftCounts.set(key, (weftCounts.get(key) || 0) + 1);
  });

  const colors = [...new Set([...warpCounts.keys(), ...weftCounts.keys()])];
  const isMetric = units === 'cm';
  const widthInUnits = num(plannedWidth);
  const lengthInUnits = isMetric
    ? (num(lengthNeededCm) ?? convertLength(lengthNeededInches, 'in', 'cm'))
    : (num(lengthNeededInches) ?? convertLength(lengthNeededCm, 'cm', 'in'));
  const wovenInUnits = isMetric
    ? (num(wovenLengthCm) ?? convertLength(wovenLengthInches, 'in', 'cm'))
    : (num(wovenLengthInches) ?? convertLength(wovenLengthCm, 'cm', 'in'));
  const endsPerUnit = num(epi);
  const picksPerUnit = num(ppi);
  const threadRepeats = num(threadingRepeats) || 1;
  const explicitEnds = num(totalWarpEnds);
  const preferCustomEnds =
    threadingRepeatMode === 'custom' && explicitEnds !== null && explicitEnds > 0;

  // Sett (EPI/EPC and PPI/PPC) uses the active unit directly when known;
  // custom threading repeats / manual brackets override width-based ends when active.
  const totalEnds = preferCustomEnds
    ? explicitEnds
    : endsPerUnit && widthInUnits
      ? endsPerUnit * widthInUnits
      : explicitEnds && explicitEnds > 0
        ? explicitEnds
        : warpColors.length * threadRepeats;
  const explicitPicks = num(totalPicksOverride);
  const totalPicks = explicitPicks && explicitPicks > 0
    ? explicitPicks
    : picksPerUnit && wovenInUnits
      ? picksPerUnit * wovenInUnits
      : weftColors.length * (num(repeatCount) || 1);
  const effectiveWidth = preferCustomEnds
    ? (endsPerUnit && totalEnds ? totalEnds / endsPerUnit : widthInUnits)
    : (widthInUnits || (endsPerUnit && explicitEnds ? explicitEnds / endsPerUnit : null));
  const hasWarpPlan = Boolean((widthInUnits && widthInUnits > 0) || (explicitEnds && explicitEnds > 0));

  let warpInchesTotal = null;
  let weftInchesTotal = null;
  let warpCmTotal = null;
  let weftCmTotal = null;

  if (isMetric) {
    warpCmTotal = lengthInUnits && hasWarpPlan ? totalEnds * lengthInUnits : null;
    weftCmTotal = wovenInUnits && effectiveWidth ? totalPicks * effectiveWidth : null;
    warpInchesTotal = warpCmTotal !== null ? warpCmTotal / CM_PER_INCH : null;
    weftInchesTotal = weftCmTotal !== null ? weftCmTotal / CM_PER_INCH : null;
  } else {
    warpInchesTotal = lengthInUnits && hasWarpPlan ? totalEnds * lengthInUnits : null;
    weftInchesTotal = wovenInUnits && effectiveWidth ? totalPicks * effectiveWidth : null;
    warpCmTotal = warpInchesTotal !== null ? warpInchesTotal * CM_PER_INCH : null;
    weftCmTotal = weftInchesTotal !== null ? weftInchesTotal * CM_PER_INCH : null;
  }

  const warpYardsTotal = warpInchesTotal !== null ? warpInchesTotal / INCHES_PER_YARD : null;
  const weftYardsTotal = weftInchesTotal !== null ? weftInchesTotal / INCHES_PER_YARD : null;
  const warpMetersTotal = warpCmTotal !== null ? warpCmTotal / CM_PER_METER : null;
  const weftMetersTotal = weftCmTotal !== null ? weftCmTotal / CM_PER_METER : null;
  const warpDenominator = effectiveWarpColors.length;

  return colors.map((color) => {
    const ends = warpCounts.get(color) || 0;
    const picks = weftCounts.get(color) || 0;
    const usage = ends && picks ? 'warp and weft' : ends ? 'warp' : 'weft';
    const warpFrac = warpDenominator ? ends / warpDenominator : 0;
    const weftFrac = weftColors.length ? picks / weftColors.length : 0;

    const warpInches = warpInchesTotal !== null && warpDenominator ? warpInchesTotal * warpFrac : null;
    const weftInches = weftInchesTotal !== null && weftColors.length ? weftInchesTotal * weftFrac : null;
    const inches = warpInches === null && weftInches === null ? null : (warpInches || 0) + (weftInches || 0);

    const warpCm = warpCmTotal !== null && warpDenominator ? warpCmTotal * warpFrac : null;
    const weftCm = weftCmTotal !== null && weftColors.length ? weftCmTotal * weftFrac : null;
    const cm = warpCm === null && weftCm === null ? null : (warpCm || 0) + (weftCm || 0);

    const warpYards = warpYardsTotal !== null && warpDenominator ? warpYardsTotal * warpFrac : null;
    const weftYards = weftYardsTotal !== null && weftColors.length ? weftYardsTotal * weftFrac : null;
    const yards = warpYards === null && weftYards === null ? null : (warpYards || 0) + (weftYards || 0);

    const warpMeters = warpMetersTotal !== null && warpDenominator ? roundMeters(warpMetersTotal * warpFrac) : null;
    const weftMeters = weftMetersTotal !== null && weftColors.length ? roundMeters(weftMetersTotal * weftFrac) : null;
    const meters = warpCm === null && weftCm === null ? null : roundMeters(((warpCm || 0) + (weftCm || 0)) / CM_PER_METER);

    return {
      color,
      usage,
      ends,
      picks,
      warpInches,
      weftInches,
      inches,
      warpCm,
      weftCm,
      cm,
      warpYards,
      weftYards,
      yards,
      warpMeters,
      weftMeters,
      meters,
    };
  });
}

// Aggregate step-by-step calculation breakdown for the active unit system.
export function projectLengthBreakdown({
  warpColorsLength = 0,
  weftColorsLength = 0,
  epi,
  ppi,
  plannedWidth,
  lengthInfo,
  threadingRepeats,
  treadlingRepeats: repeatCount,
  totalWarpEnds,
  threadingRepeatMode = 'auto',
  units = 'in',
  totalPicksOverride = null,
}) {
  const isMetric = units === 'cm';
  const widthInUnits = num(plannedWidth);
  const lengthInUnits = isMetric
    ? (lengthInfo?.cm ?? convertLength(lengthInfo?.inches, 'in', 'cm'))
    : (lengthInfo?.inches ?? convertLength(lengthInfo?.cm, 'cm', 'in'));
  const wovenInUnits = isMetric
    ? (lengthInfo?.wovenWithTakeUpCm ?? convertLength(lengthInfo?.wovenWithTakeUpInches, 'in', 'cm'))
    : (lengthInfo?.wovenWithTakeUpInches ?? convertLength(lengthInfo?.wovenWithTakeUpCm, 'cm', 'in'));

  const endsPerUnit = num(epi);
  const picksPerUnit = num(ppi);
  const explicitEnds = num(totalWarpEnds);
  const preferCustomEnds =
    threadingRepeatMode === 'custom' && explicitEnds !== null && explicitEnds > 0;

  const totalEnds = preferCustomEnds
    ? explicitEnds
    : endsPerUnit && widthInUnits
      ? endsPerUnit * widthInUnits
      : explicitEnds && explicitEnds > 0
        ? explicitEnds
        : warpColorsLength * (num(threadingRepeats) || 1);
  const effectiveWidth = preferCustomEnds
    ? (endsPerUnit && totalEnds ? totalEnds / endsPerUnit : widthInUnits)
    : (widthInUnits || (endsPerUnit && explicitEnds ? explicitEnds / endsPerUnit : null));

  if (!lengthInUnits || lengthInUnits <= 0) return null;
  if ((!effectiveWidth || effectiveWidth <= 0) && (!explicitEnds || explicitEnds <= 0)) return null;

  const explicitPicks = num(totalPicksOverride);
  const totalPicks = explicitPicks && explicitPicks > 0
    ? explicitPicks
    : picksPerUnit && wovenInUnits
      ? picksPerUnit * wovenInUnits
      : weftColorsLength * (num(repeatCount) || 1);

  if (!totalEnds && !totalPicks) return null;

  const divisor = isMetric ? CM_PER_METER : INCHES_PER_YARD;
  const warpBase = totalEnds ? totalEnds * lengthInUnits : 0;
  const weftBase = totalPicks && wovenInUnits && effectiveWidth ? totalPicks * effectiveWidth : 0;
  const totalBase = warpBase + weftBase;

  const warpOutput = isMetric ? roundMeters(warpBase / divisor) : warpBase / divisor;
  const weftOutput = isMetric ? roundMeters(weftBase / divisor) : weftBase / divisor;
  const totalOutput = isMetric ? roundMeters(totalBase / divisor) : totalBase / divisor;

  return {
    units,
    isMetric,
    divisor,
    widthInUnits: effectiveWidth || 0,
    lengthInUnits,
    wovenInUnits,
    totalEnds,
    totalPicks,
    warpBase,
    weftBase,
    totalBase,
    warpOutput,
    weftOutput,
    totalOutput,
    warpSub: splitSubUnits(warpBase, units),
    weftSub: splitSubUnits(weftBase, units),
    totalSub: splitSubUnits(totalBase, units),
  };
}

const roundTenths = (value) => Math.round(Number(value) * 10) / 10;
const roundHundredths = (value) => Math.round(Number(value) * 100) / 100;

export function formatEditableYarnAmount(value, isMetric = false) {
  const n = num(value);
  if (n === null || n <= 0) return '0';
  const rounded = isMetric ? roundMeters(n) : roundTenths(n);
  return String(rounded ?? 0);
}

export function resolveStashYardsPerGram({ stashItem = null, priorEntry = null, detail = null } = {}) {
  const fromStash = stashYardsPerGram(stashItem);
  if (fromStash) return { yardsPerGram: fromStash, source: 'stash' };

  const fromPrior = stashYardsPerGram(priorEntry);
  if (fromPrior) return { yardsPerGram: fromPrior, source: 'prior' };

  const fromDetail = stashYardsPerGram(detail);
  if (fromDetail) return { yardsPerGram: fromDetail, source: 'detail' };

  const wpi = stashItem?.wpi || detail?.wpi;
  if (wpi) {
    const spec = yarnSpec({
      wpi,
      fiber: stashItem?.fiber || detail?.fiber || 'other',
      construction: stashItem?.construction || detail?.construction || '2-ply',
    });
    if (spec?.gramsPerYard > 0) {
      return { yardsPerGram: 1 / spec.gramsPerYard, source: 'wpi' };
    }
  }

  return { yardsPerGram: null, source: null };
}

export function computeActualYarnAmounts({
  editEntry,
  rawInput,
  fallbackYards = 0,
  isMetric = false,
  stashItem = null,
  detail = null,
  priorEntry = null,
}) {
  const safeFallbackYards = Math.max(0, Number(fallbackYards) || 0);
  const resolved = resolveStashYardsPerGram({ stashItem, priorEntry, detail });
  const yardsPerGram = resolved.yardsPerGram;
  const canUseGrams = Boolean(yardsPerGram || (stashItem && stashItem.grams != null));

  const hasEditObject = editEntry && typeof editEntry === 'object';
  const hasRaw = rawInput !== undefined && rawInput !== null;
  const isEdited = hasEditObject || hasRaw;
  const inputUnit = hasEditObject
    ? (editEntry.inputUnit || (isMetric ? 'm' : 'yd'))
    : (isMetric ? 'm' : 'yd');
  const rawValue = hasEditObject ? editEntry.inputValue : rawInput;

  let actualYards = roundHundredths(safeFallbackYards);
  let actualGrams =
    yardsPerGram && actualYards > 0 ? roundTenths(actualYards / yardsPerGram) : 0;
  let isValid = true;

  if (isEdited) {
    const trimmed = String(rawValue ?? '').replace(/,/g, '').trim();
    if (trimmed === '') {
      actualYards = 0;
      actualGrams = 0;
    } else {
      const parsed = Number(trimmed);
      if (!Number.isFinite(parsed) || parsed < 0) {
        isValid = false;
        actualYards = 0;
        actualGrams = 0;
      } else if (inputUnit === 'g') {
        actualGrams = roundTenths(parsed);
        actualYards = yardsPerGram ? roundHundredths(parsed * yardsPerGram) : 0;
      } else {
        actualYards =
          inputUnit === 'm'
            ? roundHundredths(parsed / METERS_PER_YARD)
            : roundHundredths(parsed);
        actualGrams =
          yardsPerGram && actualYards > 0 ? roundTenths(actualYards / yardsPerGram) : 0;
      }
    }
  }

  return {
    actualYards,
    actualMeters: roundMeters(actualYards * METERS_PER_YARD) ?? 0,
    actualGrams,
    yardsPerGram,
    ratioSource: resolved.source,
    canUseGrams,
    inputUnit,
    isEdited,
    isValid,
  };
}

// Compute net delta updates per stash item relative to what this project previously deducted.
// Positive delta subtracts more from stash; negative delta returns yarn to stash; zero makes no write.
export function computeStashAdjustments({
  linkedEntries = [],
  stashList = [],
  priorDeductions = null,
  alreadyDeductedFlag = false,
}) {
  const stashById = new Map((stashList || []).map((item) => [item.id, item]));
  const priorMap = new Map();

  if (priorDeductions && typeof priorDeductions === 'object' && Object.keys(priorDeductions).length > 0) {
    for (const [id, entry] of Object.entries(priorDeductions)) {
      if (!entry) continue;
      priorMap.set(id, {
        yards: Math.max(0, Number(entry.yards) || 0),
        grams: Math.max(0, Number(entry.grams) || 0),
      });
    }
  } else if (alreadyDeductedFlag) {
    // Legacy projects completed before stash_deduction_log existed: use estimated usage as baseline
    for (const entry of linkedEntries) {
      const id = entry?.stashItem?.id;
      if (!id) continue;
      const estYards = Math.max(0, Number(entry.usedYards) || 0);
      const estGrams = Math.max(0, Number(entry.usedGrams) || 0);
      if (estYards <= 0 && estGrams <= 0) continue;
      const prev = priorMap.get(id) || { yards: 0, grams: 0 };
      prev.yards = roundHundredths(prev.yards + estYards);
      prev.grams = roundTenths(prev.grams + estGrams);
      priorMap.set(id, prev);
    }
  }

  const targetMap = new Map();
  for (const entry of linkedEntries) {
    const id = entry?.stashItem?.id;
    if (!id) continue;
    const prev = targetMap.get(id) || {
      stashItem: entry.stashItem,
      yards: 0,
      grams: 0,
      hasGrams: false,
    };
    prev.yards = roundHundredths(prev.yards + Math.max(0, Number(entry.actualYards) || 0));
    if (entry.actualGrams > 0) {
      prev.grams = roundTenths(prev.grams + Number(entry.actualGrams));
      prev.hasGrams = true;
    }
    targetMap.set(id, prev);
  }

  const allIds = new Set([...priorMap.keys(), ...targetMap.keys()]);
  const updates = [];
  const byStashId = {};
  const nextDeductionLog = {};
  let netDeltaYards = 0;
  let netDeltaGrams = 0;

  for (const id of allIds) {
    const prior = priorMap.get(id) || { yards: 0, grams: 0 };
    const target = targetMap.get(id) || {
      stashItem: stashById.get(id) || null,
      yards: 0,
      grams: 0,
      hasGrams: false,
    };
    const stashItem = target.stashItem || stashById.get(id);

    if (target.yards > 0 || target.grams > 0) {
      nextDeductionLog[id] = {
        yards: roundHundredths(target.yards),
        grams: roundTenths(target.grams),
      };
    }

    if (!stashItem) continue;

    const tracksYards = stashItem.yards != null;
    const tracksGrams = stashItem.grams != null && (target.hasGrams || prior.grams > 0);

    const rawDeltaYards = tracksYards
      ? roundHundredths((target.yards || 0) - (prior.yards || 0))
      : 0;
    const rawDeltaGrams = tracksGrams
      ? roundTenths((target.grams || 0) - (prior.grams || 0))
      : 0;

    const yardsChanged = tracksYards && Math.abs(rawDeltaYards) >= 0.01;
    const gramsChanged = tracksGrams && Math.abs(rawDeltaGrams) >= 0.05;

    const resultingYards = tracksYards
      ? Math.max(0, roundTenths(Number(stashItem.yards || 0) - rawDeltaYards))
      : null;
    const resultingGrams = stashItem.grams != null
      ? Math.max(0, roundTenths(Number(stashItem.grams || 0) - rawDeltaGrams))
      : null;

    byStashId[id] = {
      stashId: id,
      hasChange: yardsChanged || gramsChanged,
      deltaYards: rawDeltaYards,
      deltaGrams: rawDeltaGrams,
      resultingYards,
      resultingGrams,
    };

    if (!yardsChanged && !gramsChanged) continue;

    const payload = {};
    if (tracksYards) {
      payload.yards = resultingYards;
    }
    if (tracksGrams) {
      payload.grams = resultingGrams;
    }

    netDeltaYards = roundHundredths(netDeltaYards + rawDeltaYards);
    netDeltaGrams = roundTenths(netDeltaGrams + rawDeltaGrams);

    updates.push({
      stashItem,
      payload,
      deltaYards: rawDeltaYards,
      deltaGrams: rawDeltaGrams,
      resultingYards,
      resultingGrams,
      targetYards: target.yards,
      targetGrams: target.grams,
      priorYards: prior.yards,
      priorGrams: prior.grams,
    });
  }

  return {
    updates,
    byStashId,
    hasChanges: updates.length > 0,
    nextDeductionLog,
    netDeltaYards,
    netDeltaGrams,
  };
}


