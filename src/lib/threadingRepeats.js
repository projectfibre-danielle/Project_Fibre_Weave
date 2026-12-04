// How many times the threading repeats across the cloth the weaver planned.
// The threading is read right to left, so a partial repeat takes the ends
// nearest warp end 1 and grows leftwards.
import { toInches } from '@/lib/projectMath';

const num = (value) => {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : null;
};

// Round to a readable repeat count: 6.5 stays 6.5, 6.25 becomes 6.3.
export const formatRepeats = (value) => {
  const n = num(value);
  if (n === null) return '';
  return `${Math.round(n * 10) / 10}x`;
};

/**
 * Assign vertical lanes (0 = top, higher = bottom) to horizontal brackets so
 * overlapping brackets always stack shortest-at-top to longest-at-bottom.
 */
export function assignHorizontalBracketLanes(brackets = []) {
  if (!Array.isArray(brackets) || !brackets.length) return [];
  const indexed = brackets.map((b, idx) => {
    const start = Number(b.start ?? 0);
    const end = Number(b.end ?? 0);
    return {
      ...b,
      start,
      end,
      _idx: idx,
      _span: Math.max(0, end - start + 1),
    };
  });
  const ordered = [...indexed].sort(
    (a, b) => a._span - b._span || a.start - b.start || a._idx - b._idx
  );
  const laneRanges = [];
  const assigned = new Map();

  for (const item of ordered) {
    let lane = 0;
    while (lane < laneRanges.length) {
      const overlaps = laneRanges[lane].some(
        (r) => !(item.end < r.start || item.start > r.end)
      );
      if (!overlaps) break;
      lane += 1;
    }
    if (!laneRanges[lane]) laneRanges[lane] = [];
    laneRanges[lane].push({ start: item.start, end: item.end });
    assigned.set(item._idx, lane);
  }

  return indexed.map(({ _idx, _span, ...rest }) => ({
    ...rest,
    lane: assigned.get(_idx) ?? 0,
  }));
}

export function threadingRepeatPlan({
  epi,
  plannedWidth,
  units = 'in',
  threadCount = 0,
  customCount,
  mode = 'auto',
}) {
  const count = Math.max(0, Math.round(num(threadCount) || 0));
  if (!count) return null;

  let total = null;
  let endsNeeded = null;

  if (mode === 'custom') {
    total = num(customCount);
    if (total && total > 0) endsNeeded = Math.round(total * count);
  } else {
    const ends = num(epi);
    const width = toInches(plannedWidth, units);
    if (!ends || ends <= 0 || !width || width <= 0) return null;
    endsNeeded = Math.round(ends * width);
    total = endsNeeded / count;
  }

  if (!total || total <= 0) return null;

  const whole = Math.floor(total);
  const partialEnds = Math.max(0, Math.round((total - whole) * count));
  const rawBrackets = [];
  const hasPartial = partialEnds > 0;
  const hasWhole = whole >= 2 || (whole === 1 && hasPartial);
  // Keep whole first and partial second so the Warping Companion reads partial last.
  if (hasWhole) {
    rawBrackets.push({ start: 0, end: count - 1, count: whole, lane: hasPartial ? 1 : 0 });
  }
  if (hasPartial) {
    rawBrackets.push({ start: 0, end: partialEnds - 1, count: 1, lane: 0 });
  }
  const brackets = assignHorizontalBracketLanes(rawBrackets);

  return { total, whole, partialEnds, endsNeeded, brackets, label: formatRepeats(total) };
}

export function planFromThreadingBrackets(brackets = [], threadCount = 0) {
  const count = Math.max(0, Math.round(num(threadCount) || 0));
  if (!count || !Array.isArray(brackets) || !brackets.length) return null;

  const full = brackets.find(
    (b) => (b.start ?? 0) === 0 && (b.end ?? 0) === count - 1 && (Number(b.count) || 0) >= 1
  );
  if (!full) return null;

  const partial = brackets.find(
    (b) => b !== full && (b.start ?? 0) === 0 && (b.end ?? 0) >= 0 && (b.end ?? 0) < count - 1
  );
  const whole = Math.max(0, Math.round(Number(full.count) || 0));
  const partialEnds = partial
    ? Math.max(
        0,
        Math.min(
          count,
          ((partial.end ?? 0) - (partial.start ?? 0) + 1) * Math.max(1, Math.round(Number(partial.count) || 1))
        )
      )
    : 0;
  const total = whole + partialEnds / count;
  if (total <= 0) return null;

  return {
    total,
    whole,
    partialEnds,
    endsNeeded: whole * count + partialEnds,
    brackets: assignHorizontalBracketLanes(brackets),
    label: formatRepeats(total),
  };
}
