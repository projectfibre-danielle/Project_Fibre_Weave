// Project maths shared by the notes panel, the companions and the exports.
// Everything here is derived from what the weaver entered, so nothing is stored.

const num = (value) => {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : null;
};

export const LENGTH_UNITS = ['in', 'cm'];
export const TAKE_UP_MODES = ['percent', 'in', 'cm'];

export const unitLabel = (units) => (units === 'cm' ? 'cm' : 'in');

// Project lengths are stored in whichever unit the project uses, so convert as needed.
export function convertLength(value, from = 'in', to = 'in') {
  const n = num(value);
  if (n === null) return null;
  if (from === to) return n;
  return from === 'cm' ? n / 2.54 : n * 2.54;
}

export const toInches = (value, units = 'in') => convertLength(value, units, 'in');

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
    woven,
    fringeEach,
    fringeTotal,
    waste,
    takeUp: takeUpAmount,
    wovenWithTakeUp,
    wovenWithTakeUpInches: toInches(wovenWithTakeUp, units),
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
export function treadlingRepeats({ ppi, lengthInches, weftPicks }) {
  const picksPerInch = num(ppi);
  const length = num(lengthInches);
  const picks = num(weftPicks);
  if (!picksPerInch || picksPerInch <= 0 || !length || length <= 0 || !picks || picks <= 0) return null;
  return Math.max(1, Math.ceil((picksPerInch * length) / picks));
}

// The same repeat count kept as whole repeats plus the part of one more repeat
// the weaver still needs: 2.5 repeats reads as { full: 2, partial: 0.5 }.
export function treadlingRepeatParts({ ppi, lengthInches, weftPicks }) {
  const picksPerInch = num(ppi);
  const length = num(lengthInches);
  const picks = num(weftPicks);
  if (!picksPerInch || picksPerInch <= 0 || !length || length <= 0 || !picks || picks <= 0) return null;
  const total = (picksPerInch * length) / picks;
  const full = Math.floor(total);
  return { total, full, partial: total - full };
}

// The repeats the project uses: worked out from PPI and the woven length plus take up,
// or the count the weaver set by hand.
export function treadlingRepeatPlan({ ppi, lengthInches, weftPicks, customCount, mode = 'auto' }) {
  if (mode !== 'custom') return treadlingRepeatParts({ ppi, lengthInches, weftPicks });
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

// Grams Needed = Yards Needed / (stash_yards / stash_grams)
export function stashGramsNeeded(yardsNeeded, stashSource) {
  const yards = num(yardsNeeded);
  const ypg = stashYardsPerGram(stashSource);
  if (yards === null || yards <= 0 || !ypg) return null;
  return yards / ypg;
}

// Wet-finishing shrinkage and take-up percentages (both loss % and retained %).
export function wetFinishingMetrics({
  weavingWidth,
  widthAfterWetFinishing,
  totalPicks,
  ppi,
  lengthAfterWetFinishing,
  units = 'in',
}) {
  const wBefore = num(weavingWidth);
  const wAfter = num(widthAfterWetFinishing);
  let shrinkage = null;
  if (wBefore && wBefore > 0 && wAfter !== null && wAfter >= 0) {
    const retainedPct = (wAfter / wBefore) * 100;
    const lossPct = ((wBefore - wAfter) / wBefore) * 100;
    shrinkage = {
      before: wBefore,
      after: wAfter,
      retainedPct,
      lossPct,
    };
  }

  const picksTotal = num(totalPicks);
  const picksPerInch = num(ppi);
  const lAfter = num(lengthAfterWetFinishing);
  let takeUp = null;
  if (picksTotal && picksTotal > 0 && picksPerInch && picksPerInch > 0) {
    const onLoomInches = picksTotal / picksPerInch;
    const onLoomInUnits = convertLength(onLoomInches, 'in', units);
    if (lAfter !== null && lAfter >= 0 && onLoomInUnits && onLoomInUnits > 0) {
      const lAfterInches = toInches(lAfter, units);
      const retainedPct = (lAfterInches / onLoomInches) * 100;
      const lossPct = ((onLoomInches - lAfterInches) / onLoomInches) * 100;
      takeUp = {
        onLoomLength: onLoomInUnits,
        after: lAfter,
        retainedPct,
        lossPct,
      };
    } else {
      takeUp = {
        onLoomLength: onLoomInUnits,
        after: null,
        retainedPct: null,
        lossPct: null,
      };
    }
  }

  return { shrinkage, takeUp };
}

const swatchOf = (value) => {
  const match = String(value || '').match(/#[0-9a-fA-F]{3,8}/);
  return match ? match[0] : '#2d1f3d';
};

// One row per distinct color, with the yardage that color needs in the warp and the weft.
export function yarnUsage({
  warpColors = [], weftColors = [], epi, ppi, plannedWidth, units = 'in',
  lengthNeededInches, wovenLengthInches, threadingRepeats, treadlingRepeats: repeatCount,
}) {
  const warpCounts = new Map();
  warpColors.forEach((color) => {
    const key = swatchOf(color);
    warpCounts.set(key, (warpCounts.get(key) || 0) + 1);
  });
  const weftCounts = new Map();
  weftColors.forEach((color) => {
    const key = swatchOf(color);
    weftCounts.set(key, (weftCounts.get(key) || 0) + 1);
  });

  const colors = [...new Set([...warpCounts.keys(), ...weftCounts.keys()])];
  const width = toInches(plannedWidth, units);
  const length = num(lengthNeededInches);
  const wovenLength = num(wovenLengthInches);
  const endsPerInch = num(epi);
  const picksPerInch = num(ppi);
  const threadRepeats = num(threadingRepeats) || 1;

  // EPI and PPI describe the woven cloth, so they win when both are known.
  const totalEnds = endsPerInch && width ? endsPerInch * width : warpColors.length * threadRepeats;
  const totalPicks = picksPerInch && wovenLength ? picksPerInch * wovenLength : weftColors.length * (num(repeatCount) || 1);

  // The warp runs the whole length needed; the weft only fills the woven length.
  const warpYardsTotal = length && width ? (totalEnds * length) / 36 : null;
  const weftYardsTotal = wovenLength && width ? (totalPicks * width) / 36 : null;

  return colors.map((color) => {
    const ends = warpCounts.get(color) || 0;
    const picks = weftCounts.get(color) || 0;
    const usage = ends && picks ? 'warp and weft' : ends ? 'warp' : 'weft';
    const warpYards = warpYardsTotal !== null && warpColors.length
      ? warpYardsTotal * (ends / warpColors.length)
      : null;
    const weftYards = weftYardsTotal !== null && weftColors.length
      ? weftYardsTotal * (picks / weftColors.length)
      : null;
    const yards = warpYards === null && weftYards === null ? null : (warpYards || 0) + (weftYards || 0);
    return { color, usage, ends, picks, warpYards, weftYards, yards };
  });
}
