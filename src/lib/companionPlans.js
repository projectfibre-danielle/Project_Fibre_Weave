// Plans the weaving and warping companions read from a saved draft.
// Everything here is derived, so a companion never edits the draft.

const HEX = /#[0-9a-fA-F]{3,8}/;

// Marled yarns are stored as a CSS gradient, so pull out a usable swatch colour.
export function swatch(value, fallback = '#2d1f3d') {
  const match = String(value || '').match(/#[0-9a-fA-F]{3,8}/);
  return match ? match[0] : fallback;
}

// Shaft a warp end is threaded on, 1-based. 0 means the end is not threaded.
export function shaftOf(threadingRow) {
  if (!Array.isArray(threadingRow)) return 0;
  const index = threadingRow.findIndex(Boolean);
  return index < 0 ? 0 : index + 1;
}

export function threadingOrder(threading = [], ends = 0) {
  const count = Math.max(ends, threading?.length || 0);
  return Array.from({ length: count }, (_, e) => shaftOf(threading?.[e]));
}

/**
 * Count heddles/threads needed per shaft across BOTH:
 * - the base threading grid (`draft.threading`)
 * - any threading repeats, partial repeats, brackets, and non-repeated ends (`warpingPlan`).
 */
export function computeShaftHeddlesPlan({
  threading = [],
  shafts = 4,
  warpEnds = 0,
  warpingPlan = null,
  plan = null,
} = {}) {
  const endCount = Math.max(0, Math.round(Number(warpEnds) || threading?.length || 0));
  const minShafts = Math.max(1, Math.round(Number(shafts) || 4));

  const gridCountsMap = new Map();
  let maxShaftObserved = minShafts;
  let unthreadedInGrid = 0;

  for (let e = 0; e < endCount; e++) {
    const s = shaftOf(threading?.[e]);
    if (s > 0) {
      gridCountsMap.set(s, (gridCountsMap.get(s) || 0) + 1);
      if (s > maxShaftObserved) maxShaftObserved = s;
    } else {
      unthreadedInGrid += 1;
    }
  }

  const totalCountsMap = new Map();
  let unassignedInPlan = 0;
  let totalPlannedEnds = 0;

  if (Array.isArray(warpingPlan?.entries) && warpingPlan.entries.length > 0) {
    totalPlannedEnds = warpingPlan.entries.length;
    for (let i = 0; i < warpingPlan.entries.length; i++) {
      const s = Number(warpingPlan.entries[i]?.shaft) || 0;
      if (s > 0) {
        totalCountsMap.set(s, (totalCountsMap.get(s) || 0) + 1);
        if (s > maxShaftObserved) maxShaftObserved = s;
      } else {
        unassignedInPlan += 1;
      }
    }
  } else if (plan && Number(plan.endsNeeded) > 0 && endCount > 0) {
    const whole = Math.max(0, Number(plan.whole) || 0);
    const partialEnds = Math.max(0, Math.min(endCount, Number(plan.partialEnds) || 0));
    totalPlannedEnds = whole * endCount + partialEnds;
    gridCountsMap.forEach((count, s) => {
      totalCountsMap.set(s, count * whole);
    });
    unassignedInPlan = unthreadedInGrid * whole;
    for (let e = 0; e < partialEnds; e++) {
      const s = shaftOf(threading?.[e]);
      if (s > 0) {
        totalCountsMap.set(s, (totalCountsMap.get(s) || 0) + 1);
      } else {
        unassignedInPlan += 1;
      }
    }
  } else {
    totalPlannedEnds = endCount;
    gridCountsMap.forEach((count, s) => {
      totalCountsMap.set(s, count);
    });
    unassignedInPlan = unthreadedInGrid;
  }

  const rows = [];
  let totalInGrid = 0;
  let totalAddedByRepeats = 0;
  let grandTotal = 0;

  for (let s = 1; s <= maxShaftObserved; s++) {
    const gridCount = gridCountsMap.get(s) || 0;
    const totalCount = totalCountsMap.get(s) || 0;
    const repeatAddedCount = totalCount - gridCount;
    totalInGrid += gridCount;
    totalAddedByRepeats += repeatAddedCount;
    grandTotal += totalCount;
    rows.push({
      shaft: s,
      gridCount,
      repeatAddedCount,
      totalCount,
    });
  }

  return {
    rows,
    shaftCount: maxShaftObserved,
    totalInGrid,
    totalAddedByRepeats,
    grandTotal,
    totalPlannedEnds,
    unthreadedInGrid,
    unassignedInPlan,
    truncated: Boolean(warpingPlan?.truncated),
  };
}

// Treadles pressed on each pick, 1-based.
export function pickSequence(treadling = [], weftPicks = 0) {
  const picks = Math.max(weftPicks, treadling?.length || 0);
  return Array.from({ length: picks }, (_, p) => {
    const row = treadling[p] || [];
    const treadles = [];
    row.forEach((value, t) => {
      if (value) treadles.push(t + 1);
    });
    return treadles;
  });
}

// The shafts a treadle lifts and sinks on this loom.
export function shaftsForTreadle({ tieUp, tieUpStates, treadle, shafts, countermarch, sinkingShaft }) {
  const t = treadle - 1;
  const lifted = [];
  const sunk = [];
  for (let s = 0; s < (shafts || 0); s++) {
    if (countermarch) {
      const state = tieUpStates?.[t]?.[s] || 0;
      if (state === 1) lifted.push(s + 1);
      else if (state === 2) sunk.push(s + 1);
    } else {
      const tied = !!tieUp?.[t]?.[s];
      if (sinkingShaft ? !tied : tied) lifted.push(s + 1);
      else sunk.push(s + 1);
    }
  }
  return { lifted, sunk };
}

// Consecutive ends of the same color, in warp order.
export function colorRuns(colors = []) {
  const runs = [];
  colors.forEach((color) => {
    const last = runs[runs.length - 1];
    if (last && last.color === color) last.count += 1;
    else runs.push({ color, count: 1 });
  });
  return runs;
}

// The smallest block that repeats from start to end.
export function detectRepeat(sequence = []) {
  const total = sequence.length;
  if (!total) return { unit: [], period: 0, count: 0 };
  for (let period = 1; period <= total; period++) {
    if (total % period !== 0) continue;
    let matches = true;
    for (let i = period; i < total; i++) {
      if (sequence[i] !== sequence[i % period]) {
        matches = false;
        break;
      }
    }
    if (matches) return { unit: sequence.slice(0, period), period, count: total / period };
  }
  return { unit: sequence, period: total, count: 1 };
}

// Ends per dent for one inch/cm of warp, spread as evenly as the reed allows,
// plus centered empty-dent spacing when reedLength is supplied.
// When doubleWidth is true, on-loom width is halved (width / 2) and ends per dent
// are doubled so both top and bottom layers share each dent.
const MAX_SLEY_CYCLE = 500;

function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function sleyingPlan(
  epi,
  reedSize,
  { reedLength, plannedWidth, totalEnds, preferTotalEnds = false, units = 'in', doubleWidth = false } = {}
) {
  const ends = parseFloat(epi);
  const rawReed = parseFloat(reedSize);
  const reed = Number.isFinite(rawReed) ? Math.round(rawReed) : NaN;
  if (!Number.isFinite(ends) || ends <= 0 || !Number.isFinite(reed) || reed <= 0) return null;
  const isDouble = Boolean(doubleWidth);
  const rawTotalEnds = parseFloat(totalEnds);
  const layerCounts =
    isDouble && Number.isFinite(rawTotalEnds) && rawTotalEnds > 0
      ? {
          totalEnds: Math.round(rawTotalEnds),
          topLayerEnds: Math.ceil(Math.round(rawTotalEnds) / 2),
          bottomLayerEnds: Math.floor(Math.round(rawTotalEnds) / 2),
        }
      : null;

  const base = Math.floor(ends / reed);
  if (!Number.isFinite(base) || base < 1) {
    return { tooFine: true, perDent: ends / reed, doubleWidth: isDouble, layerCounts };
  }
  const extra = Math.max(0, Math.round(ends - base * reed));
  const divisor = gcd(extra, reed);
  const cycleLen = Math.round(reed / divisor);
  const cycleExtra = Math.round(extra / divisor);

  let dents;
  let repeat;
  if (!Number.isFinite(cycleLen) || cycleLen <= 0 || cycleLen > MAX_SLEY_CYCLE) {
    const fallbackPerDent = isDouble ? base * 2 : base;
    dents = [fallbackPerDent];
    repeat = { unit: [fallbackPerDent], period: 1, count: reed };
  } else {
    const singleCycle = [];
    let carried = 0;
    for (let i = 0; i < cycleLen; i++) {
      carried += cycleExtra;
      if (carried >= cycleLen) {
        singleCycle.push(base + 1);
        carried -= cycleLen;
      } else {
        singleCycle.push(base);
      }
    }
    dents = isDouble ? singleCycle.map((count) => count * 2) : singleCycle;
    const cycleRepeat = detectRepeat(dents);
    repeat = {
      unit: cycleRepeat.unit,
      period: cycleRepeat.period,
      count: cycleRepeat.count * divisor,
    };
  }

  const rawReedLength = parseFloat(reedLength);
  const rawWidth = parseFloat(plannedWidth);

  let centering = null;
  if (Number.isFinite(rawReedLength) && rawReedLength > 0) {
    // reedSize and epi share the active unit (dents/in & ends/in when 'in'; dents/cm & ends/cm when 'cm').
    const totalReedDents = Math.round(rawReedLength * reed);
    const fullWidthInUnits =
      preferTotalEnds && Number.isFinite(rawTotalEnds) && rawTotalEnds > 0
        ? rawTotalEnds / ends
        : Number.isFinite(rawWidth) && rawWidth > 0
          ? rawWidth
          : (Number.isFinite(rawTotalEnds) && rawTotalEnds > 0 ? rawTotalEnds / ends : null);

    if (fullWidthInUnits !== null && fullWidthInUnits > 0) {
      const singleLayerUsedDents = Math.round(fullWidthInUnits * reed);
      const singleLayerReedTooShort = singleLayerUsedDents > totalReedDents;
      const widthInUnits = isDouble ? fullWidthInUnits / 2 : fullWidthInUnits;
      const usedDents = Math.round(widthInUnits * reed);
      const reedTooShort = usedDents > totalReedDents;
      const unusedDents = Math.max(0, totalReedDents - usedDents);
      const leftEmptyDents = Math.floor(unusedDents / 2);
      const rightEmptyDents = unusedDents - leftEmptyDents;
      const unusedEachSide = Math.max(0, (rawReedLength - widthInUnits) / 2);
      centering = {
        units,
        doubleWidth: isDouble,
        reedLength: rawReedLength,
        fullWidthInUnits,
        widthInUnits,
        totalReedDents,
        singleLayerUsedDents,
        singleLayerReedTooShort,
        usedDents,
        unusedDents,
        leftEmptyDents,
        rightEmptyDents,
        unusedEachSide,
        unusedInchesEachSide: unusedEachSide,
        reedTooShort,
      };
    } else {
      centering = {
        units,
        doubleWidth: isDouble,
        reedLength: rawReedLength,
        fullWidthInUnits: null,
        widthInUnits: null,
        totalReedDents,
        singleLayerUsedDents: null,
        singleLayerReedTooShort: false,
        usedDents: null,
        unusedDents: null,
        leftEmptyDents: null,
        rightEmptyDents: null,
        unusedEachSide: null,
        unusedInchesEachSide: null,
        reedTooShort: false,
      };
    }
  }

  return {
    even: true,
    dents,
    repeat,
    perDent: isDouble ? (ends / reed) * 2 : ends / reed,
    base: isDouble ? base * 2 : base,
    doubleWidth: isDouble,
    layerCounts,
    centering,
  };
}

export function hexOf(value, fallback = '#2d1f3d') {
  const match = String(value || '').match(/#[0-9a-fA-F]{3,8}/);
  return match ? match[0] : fallback;
}

// The yarn name the draft's Project Notes save for a colour, blank when none was given.
export function yarnNameFor(yarnDetails = [], color) {
  const hex = hexOf(color).toLowerCase();
  const detail = (yarnDetails || []).find((item) => hexOf(item.color).toLowerCase() === hex);
  return (detail?.name || '').trim();
}
