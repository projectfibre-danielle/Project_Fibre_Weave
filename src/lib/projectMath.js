// Project maths shared by the notes panel, the companions and the exports.
// Everything here is derived from what the weaver entered, so nothing is stored.

const num = (value) => {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : null;
};

export const LENGTH_UNITS = ['in', 'cm'];
export const TAKE_UP_MODES = ['percent', 'in', 'cm'];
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

// Needed Finished Length plus (Fringe * 2) plus loom waste, plus take up applied to woven length + waste.
export function lengthNeeded({ plannedLength, fringe, loomWaste, takeUp, takeUpMode = 'percent', units = 'in' }) {
  const woven = num(plannedLength);
  if (woven === null || woven <= 0) return null;
  const waste = num(loomWaste) || 0;
  const fringeEach = Math.max(0, num(fringe) || 0);
  const fringeTotal = fringeEach * 2;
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
    fringeEach,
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
  const totalPicks = picksPerUnit && wovenInUnits ? picksPerUnit * wovenInUnits : weftColors.length * (num(repeatCount) || 1);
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

  const totalPicks = picksPerUnit && wovenInUnits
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
