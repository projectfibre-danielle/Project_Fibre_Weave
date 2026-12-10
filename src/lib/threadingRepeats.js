// How many times the threading repeats across the cloth the weaver planned.
// The threading is read right to left, so a partial repeat takes the ends
// nearest warp end 1 and grows leftwards.

const MAX_EXPANDED_SETS = 500;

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

export function getRepeatDisplayValue({ mode, customValue, plan }) {
  if (mode === 'custom') {
    return String(customValue ?? '').trim();
  }
  const total = plan?.total ?? (typeof plan === 'number' ? plan : null);
  if (total === null || total === undefined) return '';
  return formatRepeats(total);
}

export function formatFractionRepeat(fraction) {
  const rounded = Math.round(fraction * 100) / 100;
  if (rounded <= 0) return '';
  return `${String(rounded).replace(/^0\./, '.')}x`;
}

export function createBracketId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `brk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Assign vertical/outward lanes (0 = topmost / furthest from warp/weft cells, higher = closer to cells).
 * - Automated project repeats stack longest closest to cells, shortest at the top.
 * - Custom/manual brackets sit above automated repeats, with newly added overlapping
 *   brackets placed in their own separate tier strictly above earlier overlapping brackets.
 * - Non-overlapping brackets share lanes without wasting space, and original array order
 *   is preserved so indices remain aligned with state.
 */
export function assignBracketLanes(brackets = []) {
  if (!Array.isArray(brackets) || !brackets.length) return [];
  const indexed = brackets.map((b, idx) => {
    const rawStart = Number(b.start ?? 0);
    const rawEnd = Number(b.end ?? 0);
    const start = Math.min(rawStart, rawEnd);
    const end = Math.max(rawStart, rawEnd);
    const order = Number.isFinite(Number(b.order)) ? Number(b.order) : idx;
    return {
      ...b,
      start,
      end,
      _idx: idx,
      _order: order,
      _span: Math.max(0, end - start + 1),
      _auto: Boolean(b.auto),
    };
  });

  // Process bottom-up from the cells outward:
  // 1. Automated repeats first (longest span closest to cells, shortest upward).
  // 2. Manual/custom repeats next in creation order (oldest closest to cells, newest strictly above).
  const ordered = [...indexed].sort((a, b) => {
    if (a._auto !== b._auto) return a._auto ? -1 : 1;
    if (a._auto) {
      return b._span - a._span || a._order - b._order || a.start - b.start || a._idx - b._idx;
    }
    return a._order - b._order || b._span - a._span || a.start - b.start || a._idx - b._idx;
  });

  const placed = [];
  const bottomLanes = new Map();
  let maxBottomLane = 0;

  for (const item of ordered) {
    let bottomLane = 0;
    for (const prev of placed) {
      const overlaps = !(item.end < prev.start || item.start > prev.end);
      if (overlaps) {
        const prevBottomLane = bottomLanes.get(prev._idx) ?? 0;
        if (prevBottomLane + 1 > bottomLane) {
          bottomLane = prevBottomLane + 1;
        }
      }
    }
    bottomLanes.set(item._idx, bottomLane);
    if (bottomLane > maxBottomLane) maxBottomLane = bottomLane;
    placed.push(item);
  }

  return indexed.map(({ _idx, _span, _order, _auto, ...rest }) => ({
    ...rest,
    lane: maxBottomLane - (bottomLanes.get(_idx) ?? 0),
  }));
}

export const assignHorizontalBracketLanes = assignBracketLanes;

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
    const width = num(plannedWidth);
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
    rawBrackets.push({ start: 0, end: count - 1, count: whole, order: 0, auto: true });
  }
  if (hasPartial) {
    rawBrackets.push({ start: 0, end: partialEnds - 1, count: 1, order: 1, auto: true });
  }
  const brackets = assignBracketLanes(rawBrackets);

  return { total, whole, partialEnds, endsNeeded, brackets, label: formatRepeats(total) };
}

export function planFromThreadingBrackets(brackets = [], threadCount = 0) {
  const count = Math.max(0, Math.round(num(threadCount) || 0));
  if (!count || !Array.isArray(brackets) || !brackets.length) return null;

  // Only treat as a simple global full+partial repeat when there are no nested sub-range tiers.
  const hasNested = brackets.some(
    (b) => Number(b.start ?? 0) > 0 || (Number(b.start ?? 0) === 0 && Number(b.end ?? 0) < count - 1 && brackets.length > 2)
  );
  if (hasNested) return null;

  const full = brackets.find(
    (b) => Number(b.start ?? 0) === 0 && Number(b.end ?? 0) === count - 1 && (Number(b.count) || 0) >= 1
  );
  if (!full) return null;

  const partial = brackets.find(
    (b) => b !== full && Number(b.start ?? 0) === 0 && Number(b.end ?? 0) >= 0 && Number(b.end ?? 0) < count - 1
  );
  const othersExist = brackets.some((b) => b !== full && b !== partial);
  if (othersExist) return null;

  const whole = Math.max(0, Math.round(Number(full.count) || 0));
  const partialEnds = partial
    ? Math.max(
        0,
        Math.min(
          count,
          (Number(partial.end ?? 0) - Number(partial.start ?? 0) + 1) * Math.max(1, Math.round(Number(partial.count) || 1))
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
    brackets: assignBracketLanes(brackets),
    label: formatRepeats(total),
    fromBrackets: true,
  };
}

/**
 * Build a containment tree from nested/overlapping brackets so outer (bottom/left)
 * brackets wrap inner (top/right) brackets cleanly.
 */
function buildBracketTree(brackets = [], maxLen = 0) {
  if (!Array.isArray(brackets) || !brackets.length || maxLen <= 0) return [];

  const normalized = brackets
    .map((b, idx) => {
      const start = Math.max(0, Math.min(maxLen - 1, Math.round(Number(b.start ?? 0))));
      const end = Math.max(start, Math.min(maxLen - 1, Math.round(Number(b.end ?? 0))));
      const count = Math.max(1, Math.round(Number(b.count) || 1));
      const order = Number.isFinite(Number(b.order)) ? Number(b.order) : idx;
      return {
        start,
        end,
        count,
        order,
        span: end - start + 1,
        label: b.label || `${count}x`,
        children: [],
      };
    })
    .filter((b) => b.span > 0);

  // Outermost first: longest span, then earliest start, then lowest creation order (closest to cells).
  normalized.sort((a, b) => b.span - a.span || a.start - b.start || a.order - b.order);

  const roots = [];
  const placed = [];

  for (const node of normalized) {
    // Search backwards (tightest containing ancestor) among already-placed nodes.
    let parent = null;
    for (let i = placed.length - 1; i >= 0; i--) {
      const candidate = placed[i];
      if (candidate.start <= node.start && node.end <= candidate.end) {
        parent = candidate;
        break;
      }
    }
    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
    placed.push(node);
  }

  const sortChildren = (nodes) => {
    nodes.sort((a, b) => a.start - b.start || a.order - b.order || b.span - a.span);
    nodes.forEach((n) => sortChildren(n.children));
  };
  sortChildren(roots);
  return roots;
}

/**
 * Expand a draft's warp or weft repeat structure (global auto/custom repeat plan + nested brackets)
 * into an ordered sequence of winding/weaving sets.
 *
 * - For threading (`direction = 'rtl-btt'`): outer→inner tiers step bottom-to-top while ends progress right-to-left (End 1 onward).
 * - For treadling (`direction = 'ltr-ttb'`): outer→inner tiers step left-to-right while picks progress top-to-bottom (Pick 1 onward).
 */
export function expandBracketedSequence({
  length = 0,
  colors = [],
  brackets = [],
  repeatPlan = null,
  unit = 'end',
  direction = 'rtl-btt',
}) {
  const baseCount = Math.max(0, length || colors.length || 0);
  if (!baseCount) {
    return { sets: [], totalItems: 0, hasNestedBrackets: false, truncated: false };
  }

  const unitSingular = unit === 'pick' ? 'Pick' : 'End';
  const unitPlural = unit === 'pick' ? 'Picks' : 'Ends';
  const manualBrackets = (brackets || []).filter((b) => !b.auto);

  const passesToRun = [];
  if (repeatPlan) {
    const whole = Math.max(0, repeatPlan.whole ?? repeatPlan.full ?? 0);
    const partialCount =
      repeatPlan.partialEnds !== undefined
        ? Math.max(0, Math.min(baseCount, repeatPlan.partialEnds || 0))
        : repeatPlan.partial && repeatPlan.partial > 0.01
          ? Math.max(1, Math.min(baseCount, Math.round(baseCount * repeatPlan.partial)))
          : 0;
    const effectiveWhole = whole === 0 && partialCount === 0 ? 1 : whole;

    for (let i = 0; i < effectiveWhole; i++) {
      passesToRun.push({
        id: `full-${i}`,
        kind: 'full',
        passLen: baseCount,
        baseTitle:
          effectiveWhole > 1 || partialCount > 0
            ? `Full repeat ${i + 1} of ${effectiveWhole}`
            : unit === 'pick'
              ? 'Full weft sequence'
              : 'Full warp color order',
        outerTier:
          effectiveWhole > 1 || partialCount > 0
            ? {
                tierLabel: `${i + 1} of ${effectiveWhole}`,
                rangeLabel: `${unitPlural} 1–${baseCount}`,
                rep: i + 1,
                count: effectiveWhole,
                kind: 'project-full',
              }
            : null,
      });
    }

    if (partialCount > 0) {
      const frac = repeatPlan?.total ? repeatPlan.total - effectiveWhole : partialCount / baseCount;
      const fracLabel = formatFractionRepeat(frac) || `${partialCount}/${baseCount}`;
      passesToRun.push({
        id: 'partial',
        kind: 'partial',
        passLen: partialCount,
        baseTitle: `Partial repeat (${fracLabel})`,
        outerTier: {
          tierLabel: `Partial (${fracLabel})`,
          rangeLabel: `${unitPlural} 1–${partialCount}`,
          rep: 1,
          count: 1,
          kind: 'project-partial',
        },
      });
    }
  } else {
    passesToRun.push({
      id: 'base-0',
      kind: 'full',
      passLen: baseCount,
      baseTitle: unit === 'pick' ? 'Full weft sequence' : 'Full warp color order',
      outerTier: null,
    });
  }

  const sets = [];
  let globalCursor = 1;
  let truncated = false;
  let hasNestedBrackets = false;

  const emitSlice = ({ id, kind, title, start, end, tiers }) => {
    if (sets.length >= MAX_EXPANDED_SETS) {
      truncated = true;
      return;
    }
    const indices = [];
    const sliceColors = [];
    for (let i = start; i <= end; i++) {
      indices.push(i);
      sliceColors.push(colors[i] || '#2d1f3d');
    }
    if (!indices.length) return;
    const count = indices.length;
    const passStartGlobal = globalCursor;
    const passEndGlobal = globalCursor + count - 1;
    globalCursor += count;

    sets.push({
      id,
      setIndex: sets.length,
      kind,
      title,
      subtitle: start === end ? `${unitSingular} ${start + 1}` : `${unitPlural} ${start + 1}–${end + 1}`,
      startOffset: start,
      indices,
      threadColors: sliceColors,
      tiers,
      direction,
      passStartGlobal,
      passEndGlobal,
    });
  };

  const walkNode = ({ rangeStart, rangeEnd, children, tiers, passId, passKind, baseTitle }) => {
    if (truncated) return;
    if (!children.length) {
      const lastTier = tiers[tiers.length - 1];
      const title =
        tiers.length > 0 && lastTier
          ? lastTier.kind?.startsWith('project-')
            ? baseTitle
            : `${lastTier.rangeLabel} · ${lastTier.tierLabel}`
          : baseTitle;
      emitSlice({
        id: `${passId}-s${sets.length}`,
        kind: passKind,
        title,
        start: rangeStart,
        end: rangeEnd,
        tiers,
      });
      return;
    }

    let cursor = rangeStart;
    children.forEach((child, cIdx) => {
      if (truncated) return;
      if (child.children.length > 0) hasNestedBrackets = true;
      const effectiveStart = Math.max(cursor, child.start);
      if (effectiveStart > cursor) {
        emitSlice({
          id: `${passId}-gap-${cIdx}-${sets.length}`,
          kind: 'section',
          title:
            cursor === effectiveStart - 1
              ? `${unitSingular} ${cursor + 1}`
              : `${unitPlural} ${cursor + 1}–${effectiveStart}`,
          start: cursor,
          end: effectiveStart - 1,
          tiers,
        });
      }

      if (child.end >= effectiveStart) {
        for (let rep = 1; rep <= child.count; rep++) {
          if (truncated) break;
          const nextTiers = [
            ...tiers,
            {
              tierLabel: `Repeat ${rep} of ${child.count} (${child.label})`,
              rangeLabel:
                effectiveStart === child.end
                  ? `${unitSingular} ${effectiveStart + 1}`
                  : `${unitPlural} ${effectiveStart + 1}–${child.end + 1}`,
              rep,
              count: child.count,
              start: effectiveStart,
              end: child.end,
              kind: 'bracket',
            },
          ];
          walkNode({
            rangeStart: effectiveStart,
            rangeEnd: child.end,
            children: child.children,
            tiers: nextTiers,
            passId: `${passId}-b${cIdx}r${rep}`,
            passKind: child.count > 1 ? 'full' : 'section',
            baseTitle,
          });
        }
        cursor = Math.max(cursor, child.end + 1);
      }
    });

    if (!truncated && cursor <= rangeEnd) {
      emitSlice({
        id: `${passId}-tail-${sets.length}`,
        kind: 'section',
        title:
          cursor === rangeEnd
            ? `${unitSingular} ${cursor + 1}`
            : `${unitPlural} ${cursor + 1}–${rangeEnd + 1}`,
        start: cursor,
        end: rangeEnd,
        tiers,
      });
    }
  };

  for (const pass of passesToRun) {
    if (truncated) break;
    const applicableBrackets = manualBrackets.filter(
      (b) => Number(b.start ?? 0) < pass.passLen
    );
    const tree = buildBracketTree(applicableBrackets, pass.passLen);
    if (tree.some((n) => n.children.length > 0)) {
      hasNestedBrackets = true;
    }
    const rootTiers = pass.outerTier ? [pass.outerTier] : [];
    walkNode({
      rangeStart: 0,
      rangeEnd: pass.passLen - 1,
      children: tree,
      tiers: rootTiers,
      passId: pass.id,
      passKind: pass.kind,
      baseTitle: pass.baseTitle,
    });
  }

  return {
    sets,
    totalItems: globalCursor - 1,
    hasNestedBrackets,
    truncated,
  };
}
