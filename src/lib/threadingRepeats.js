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
  const brackets = [];
  const hasWhole = whole >= 2;
  const hasPartial = partialEnds > 0;
  // A single pass over the threading is no repeat at all, so it stays unmarked.
  // Visually place the smallest (partial) bracket at the top (lane 0) and the
  // longest (full) bracket at the bottom (lane 1), while keeping the partial
  // bracket last in the array so the Warping Companion still reads it last.
  if (hasWhole) {
    brackets.push({ start: 0, end: count - 1, count: whole, lane: hasPartial ? 1 : 0 });
  }
  if (hasPartial) {
    brackets.push({ start: 0, end: partialEnds - 1, count: 1, lane: 0 });
  }

  return { total, whole, partialEnds, endsNeeded, brackets, label: formatRepeats(total) };
}
