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

export function parseCustomThreadingSequence(rawValue) {
  const str = String(rawValue ?? '').trim();
  if (!str) return { tokens: [], count: 0 };
  const tokens = str
    .split(/[\s,;]+/)
    .map((token) => token.trim())
    .filter((token) => /[a-zA-Z0-9]/.test(token));
  return { tokens, count: tokens.length };
}

export function parseNonRepeatedWarpEnds(rawValue) {
  const raw = String(rawValue ?? '');
  const trimmed = raw.trim();
  if (!trimmed) return { provided: false, count: 0, mode: 'none', tokens: [] };

  // A standalone integer (e.g. "0", "8", "12") represents a direct count of non-repeated ends;
  // comma- or space-separated entries (including mid-typing trailing commas like "4,") count tokens.
  if (/^\d+$/.test(trimmed)) {
    const count = Math.max(0, parseInt(trimmed, 10) || 0);
    return { provided: true, count, mode: 'count', tokens: [] };
  }

  const { tokens, count } = parseCustomThreadingSequence(trimmed);
  return { provided: true, count, mode: 'sequence', tokens };
}

export function summarizeManualThreadingBrackets(brackets = [], threadCount = 0, colors = []) {
  const count = Math.max(0, Math.round(num(threadCount) || 0));
  const manual = (Array.isArray(brackets) ? brackets : [])
    .filter((b) => !b?.auto)
    .map((b) => {
      const rawStart = Math.round(Number(b?.start ?? 0));
      const rawEnd = Math.round(Number(b?.end ?? 0));
      const start = Math.max(0, Math.min(count - 1, Math.min(rawStart, rawEnd)));
      const end = Math.max(0, Math.min(count - 1, Math.max(rawStart, rawEnd)));
      const repCount = Math.round(Number(b?.count) || 0);
      return { ...b, start, end, count: repCount };
    })
    .filter((b) => count > 0 && b.end >= b.start && b.count >= 1);

  if (!count || !manual.length) return null;

  const covered = Array(count).fill(false);
  manual.forEach((b) => {
    for (let i = b.start; i <= b.end; i++) {
      covered[i] = true;
    }
  });

  const repeatLength = covered.filter(Boolean).length;
  const nonRepeatedEnds = count - repeatLength;
  const expanded = expandBracketedSequence({
    length: count,
    colors,
    brackets: manual,
    repeatPlan: null,
    unit: 'end',
    direction: 'rtl-btt',
  });
  const endsNeeded = expanded.totalItems;
  if (!endsNeeded || endsNeeded <= 0) return null;

  const isSingleBracket = manual.length === 1;
  const singleRepeatCount = isSingleBracket ? manual[0].count : null;
  const effectiveRepeat =
    singleRepeatCount !== null
      ? singleRepeatCount
      : repeatLength > 0
        ? Math.max(0, (endsNeeded - nonRepeatedEnds) / repeatLength)
        : endsNeeded / count;

  const isGlobalFullOrPartial =
    manual.every((b) => Number(b.start) === 0) &&
    manual.some((b) => Number(b.end) === count - 1) &&
    manual.length <= 2 &&
    nonRepeatedEnds === 0 &&
    !expanded.hasNestedBrackets;

  let whole = Math.floor(effectiveRepeat);
  let partialEnds = 0;
  if (isGlobalFullOrPartial) {
    const full = manual.find((b) => b.start === 0 && b.end === count - 1);
    const partial = manual.find((b) => b !== full);
    whole = full ? full.count : 0;
    partialEnds = partial ? Math.max(0, Math.min(count, (partial.end - partial.start + 1) * partial.count)) : 0;
  }

  return {
    total: effectiveRepeat,
    whole,
    partialEnds,
    repeatLength,
    nonRepeatedEnds,
    repeatCount: effectiveRepeat,
    isSingleBracket,
    endsNeeded,
    brackets: assignBracketLanes(manual),
    label: formatRepeats(isGlobalFullOrPartial ? whole + partialEnds / count : effectiveRepeat),
    fromBrackets: true,
    usesManualBracketTree: !isGlobalFullOrPartial,
    hasSubRangeBrackets: nonRepeatedEnds > 0 || manual.some((b) => b.start > 0 || b.end < count - 1),
    expandedColors: expanded.sets.flatMap((s) => s.threadColors),
  };
}

export function threadingRepeatPlan({
  epi,
  plannedWidth,
  units = 'in',
  threadCount = 0,
  customCount,
  customRepeatSequence = '',
  nonRepeatedEndsInput = '',
  manualBrackets = [],
  warpColors = [],
  mode = 'auto',
}) {
  const count = Math.max(0, Math.round(num(threadCount) || 0));
  const bracketSummary = count ? summarizeManualThreadingBrackets(manualBrackets, count, warpColors) : null;

  if (mode === 'custom') {
    const seq = parseCustomThreadingSequence(customRepeatSequence);
    const nonRep = parseNonRepeatedWarpEnds(nonRepeatedEndsInput);
    const parsedCustomCount = num(customCount);
    const repeatLength =
      seq.count > 0
        ? seq.count
        : bracketSummary
          ? bracketSummary.repeatLength
          : count;
    const nonRepeatedEnds = nonRep.provided
      ? nonRep.count
      : bracketSummary
        ? bracketSummary.nonRepeatedEnds
        : 0;
    const repeatSource =
      seq.count > 0 ? 'sequence' : bracketSummary ? 'brackets' : 'draft';

    // When custom sequence or non-repeated ends are entered without an explicit repeat count yet,
    // use the manual bracket repeat count if present, or 1x so live end counts appear immediately.
    const hasCustomSequenceOrEdges = seq.count > 0 || nonRep.provided;
    const effectiveRepeatCount =
      parsedCustomCount !== null
        ? parsedCustomCount
        : bracketSummary && seq.count === 0
          ? bracketSummary.repeatCount
          : hasCustomSequenceOrEdges
            ? 1
            : null;

    if (effectiveRepeatCount === null || effectiveRepeatCount < 0) return null;
    if (effectiveRepeatCount === 0 && nonRepeatedEnds <= 0) return null;
    if (repeatLength <= 0 && nonRepeatedEnds <= 0) return null;

    const usesBracketExpansion =
      repeatSource === 'brackets' &&
      !nonRep.provided &&
      parsedCustomCount === null &&
      bracketSummary;

    const endsNeeded = usesBracketExpansion
      ? bracketSummary.endsNeeded
      : Math.round(repeatLength * effectiveRepeatCount + nonRepeatedEnds);

    if (!Number.isFinite(endsNeeded) || endsNeeded <= 0) return null;

    const total = effectiveRepeatCount;
    const whole = Math.floor(total);
    const partialEnds = repeatLength > 0 ? Math.max(0, Math.round((total - whole) * repeatLength)) : 0;

    // Only draw auto full-draft repeat brackets when no manual brackets exist and using the draft's own warp ends.
    const rawBrackets = [];
    if (!bracketSummary && repeatSource === 'draft' && count > 0 && nonRepeatedEnds === 0 && total > 0) {
      const hasPartial = partialEnds > 0;
      const hasWhole = whole >= 2 || (whole === 1 && hasPartial);
      if (hasWhole) {
        rawBrackets.push({ start: 0, end: count - 1, count: whole, order: 0, auto: true });
      }
      if (hasPartial) {
        rawBrackets.push({ start: 0, end: partialEnds - 1, count: 1, order: 1, auto: true });
      }
    }
    const brackets = assignBracketLanes(rawBrackets);

    return {
      mode: 'custom',
      isCustom: true,
      total,
      whole,
      partialEnds,
      repeatLength,
      nonRepeatedEnds,
      repeatCount: total,
      endsNeeded,
      brackets,
      label: formatRepeats(total),
      fromBrackets: Boolean(usesBracketExpansion),
      usesManualBracketTree: Boolean(usesBracketExpansion && bracketSummary?.usesManualBracketTree),
      repeatSource,
      expandedColors: usesBracketExpansion ? bracketSummary.expandedColors : null,
    };
  }

  // Auto mode: calculate from EPI/EPC and planned width when both are present.
  const ends = num(epi);
  const width = num(plannedWidth);
  if (ends && ends > 0 && width && width > 0 && count > 0) {
    const endsNeeded = Math.round(ends * width);
    const total = endsNeeded / count;
    if (total > 0) {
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

      return {
        mode: 'auto',
        isCustom: false,
        total,
        whole,
        partialEnds,
        repeatLength: count,
        nonRepeatedEnds: 0,
        repeatCount: total,
        endsNeeded,
        brackets,
        label: formatRepeats(total),
      };
    }
  }

  // Fallback in auto mode when EPI/width are incomplete but manual repeat brackets are marked on the draft.
  if (bracketSummary) {
    return {
      ...bracketSummary,
      mode: 'auto',
      isCustom: true,
    };
  }

  return null;
}

export function planFromThreadingBrackets(brackets = [], threadCount = 0, colors = []) {
  return summarizeManualThreadingBrackets(brackets, threadCount, colors);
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

function shaftFromThreadingRow(row) {
  if (!Array.isArray(row)) return 0;
  const idx = row.findIndex(Boolean);
  return idx < 0 ? 0 : idx + 1;
}

function shaftFromToken(token) {
  const n = parseInt(String(token ?? '').trim(), 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * Expand the full warping/threading plan (including repeat sets, partial repeats,
 * nested brackets, and non-repeating sections) into both set summaries and a flat
 * 0-based list of cumulative thread entries for "Now Threading".
 */
export function buildWarpingThreadingPlan({
  threading = [],
  warpEnds = 0,
  colors = [],
  manualBrackets = [],
  plan = null,
  customRepeatSequence = '',
  nonRepeatedEndsInput = '',
  mode = 'auto',
}) {
  const baseCount = Math.max(0, Math.round(num(warpEnds) || colors.length || threading.length || 0));
  const baseColors = Array.from({ length: baseCount }, (_, i) => colors[i] || '#2d1f3d');
  const baseShafts = Array.from({ length: baseCount }, (_, i) => shaftFromThreadingRow(threading?.[i]));

  const seq = parseCustomThreadingSequence(customRepeatSequence);
  const nonRep = parseNonRepeatedWarpEnds(nonRepeatedEndsInput);
  const useCustomInputs = mode === 'custom' && (seq.count > 0 || nonRep.provided);

  const normalizedSets = [];
  let hasNestedBrackets = false;
  let truncated = false;

  if (useCustomInputs) {
    const whole = Math.max(0, plan?.whole ?? (seq.count > 0 ? 1 : 0));
    const partialEnds = Math.max(0, plan?.partialEnds ?? 0);

    if (seq.count > 0) {
      for (let r = 0; r < whole; r++) {
        if (normalizedSets.length >= MAX_EXPANDED_SETS) {
          truncated = true;
          break;
        }
        normalizedSets.push({
          id: `custom-rep-${r}`,
          setLabel: `Set ${r + 1} of ${whole}`,
          outerContext: '',
          isNonRepeating: false,
          isPartial: false,
          threads: seq.tokens.map((token, idx) => ({
            baseEndIndex: null,
            draftEndNumber: null,
            shaft: shaftFromToken(token),
            color: baseColors.length ? baseColors[idx % baseColors.length] : '#2d1f3d',
          })),
        });
      }
      if (!truncated && partialEnds > 0) {
        normalizedSets.push({
          id: 'custom-partial',
          setLabel: 'Partial Repeat',
          outerContext: '',
          isNonRepeating: false,
          isPartial: true,
          threads: seq.tokens.slice(0, partialEnds).map((token, idx) => ({
            baseEndIndex: null,
            draftEndNumber: null,
            shaft: shaftFromToken(token),
            color: baseColors.length ? baseColors[idx % baseColors.length] : '#2d1f3d',
          })),
        });
      }
    } else if (baseCount > 0 && (whole > 0 || partialEnds > 0)) {
      const effectiveRepeatPlan = plan?.usesManualBracketTree ? null : plan;
      const effectiveBrackets = plan?.usesManualBracketTree
        ? manualBrackets
        : plan?.fromBrackets
          ? []
          : manualBrackets;
      const expanded = expandBracketedSequence({
        length: baseCount,
        colors: baseColors,
        brackets: effectiveBrackets,
        repeatPlan: effectiveRepeatPlan,
        unit: 'end',
        direction: 'rtl-btt',
      });
      hasNestedBrackets = expanded.hasNestedBrackets;
      truncated = expanded.truncated;
      expanded.sets.forEach((s) => {
        const lastTier = s.tiers?.[s.tiers.length - 1] || null;
        const outerTiers = s.tiers?.slice(0, -1) || [];
        const isPartial = lastTier?.kind === 'project-partial';
        const isNonRepeating = s.kind === 'section' && lastTier?.kind !== 'bracket';
        const setLabel = isNonRepeating
          ? 'Non-Repeating Set'
          : isPartial
            ? 'Partial Repeat'
            : lastTier?.rep && lastTier?.count
              ? `Set ${lastTier.rep} of ${lastTier.count}`
              : 'Set 1 of 1';
        const outerContext = outerTiers
          .map((t) => (t.kind === 'project-full' ? `Repeat ${t.tierLabel}` : t.tierLabel))
          .join(' · ');

        normalizedSets.push({
          id: s.id,
          setLabel,
          outerContext,
          isNonRepeating,
          isPartial,
          threads: s.indices.map((endIdx, i) => ({
            baseEndIndex: endIdx,
            draftEndNumber: endIdx + 1,
            shaft: baseShafts[endIdx] || 0,
            color: s.threadColors[i] || baseColors[endIdx] || '#2d1f3d',
          })),
        });
      });
    }

    if (!truncated && nonRep.provided && nonRep.count > 0) {
      normalizedSets.push({
        id: 'custom-non-repeating',
        setLabel: 'Non-Repeating Set',
        outerContext: '',
        isNonRepeating: true,
        isPartial: false,
        threads: Array.from({ length: nonRep.count }, (_, idx) => ({
          baseEndIndex: null,
          draftEndNumber: null,
          shaft: nonRep.mode === 'sequence' ? shaftFromToken(nonRep.tokens[idx]) : 0,
          color: baseColors.length ? baseColors[idx % baseColors.length] : '#2d1f3d',
        })),
      });
    }
  } else if (baseCount > 0) {
    const effectiveRepeatPlan = plan?.usesManualBracketTree ? null : plan;
    const effectiveBrackets = plan?.usesManualBracketTree
      ? manualBrackets
      : plan?.fromBrackets
        ? []
        : manualBrackets;
    const expanded = expandBracketedSequence({
      length: baseCount,
      colors: baseColors,
      brackets: effectiveBrackets,
      repeatPlan: effectiveRepeatPlan,
      unit: 'end',
      direction: 'rtl-btt',
    });
    hasNestedBrackets = expanded.hasNestedBrackets;
    truncated = expanded.truncated;
    expanded.sets.forEach((s) => {
      const lastTier = s.tiers?.[s.tiers.length - 1] || null;
      const outerTiers = s.tiers?.slice(0, -1) || [];
      const isPartial = lastTier?.kind === 'project-partial';
      const isNonRepeating = s.kind === 'section' && lastTier?.kind !== 'bracket';
      const setLabel = isNonRepeating
        ? 'Non-Repeating Set'
        : isPartial
          ? 'Partial Repeat'
          : lastTier?.rep && lastTier?.count
            ? `Set ${lastTier.rep} of ${lastTier.count}`
            : 'Set 1 of 1';
      const outerContext = outerTiers
        .map((t) => (t.kind === 'project-full' ? `Repeat ${t.tierLabel}` : t.tierLabel))
        .join(' · ');

      normalizedSets.push({
        id: s.id,
        setLabel,
        outerContext,
        isNonRepeating,
        isPartial,
        threads: s.indices.map((endIdx, i) => ({
          baseEndIndex: endIdx,
          draftEndNumber: endIdx + 1,
          shaft: baseShafts[endIdx] || 0,
          color: s.threadColors[i] || baseColors[endIdx] || '#2d1f3d',
        })),
      });
    });
  }

  const totalEnds = normalizedSets.reduce((sum, s) => sum + s.threads.length, 0);
  const totalSets = normalizedSets.length;
  const sets = [];
  const entries = [];
  let globalCursor = 1;

  normalizedSets.forEach((setItem, sIdx) => {
    const setLength = setItem.threads.length;
    if (!setLength) return;
    const startGlobal = globalCursor;
    const endGlobal = globalCursor + setLength - 1;
    const startIndex = entries.length;
    const hasNextSet = sIdx < totalSets - 1;
    const hasPrevSet = sIdx > 0;

    sets.push({
      id: setItem.id,
      setIndex: sIdx,
      setLabel: setItem.setLabel,
      outerContext: setItem.outerContext,
      isNonRepeating: setItem.isNonRepeating,
      isPartial: setItem.isPartial,
      setLength,
      startGlobal,
      endGlobal,
      startIndex,
    });

    setItem.threads.forEach((thread, tIdx) => {
      const globalNumber = globalCursor++;
      const threadInSet = tIdx + 1;
      const contextText = `${globalNumber} of ${totalEnds} • ${setItem.setLabel} (Thread ${threadInSet} of ${setLength})`;

      entries.push({
        globalIndex: entries.length,
        globalNumber,
        totalEnds,
        setIndex: sIdx,
        totalSets,
        setLabel: setItem.setLabel,
        outerContext: setItem.outerContext,
        isNonRepeating: setItem.isNonRepeating,
        isPartial: setItem.isPartial,
        threadInSet,
        setLength,
        contextText,
        baseEndIndex: thread.baseEndIndex,
        draftEndNumber: thread.draftEndNumber,
        shaft: thread.shaft,
        color: thread.color,
        isFirstInSet: tIdx === 0,
        isEndOfSet: tIdx === setLength - 1,
        hasNextSet,
        hasPrevSet,
      });
    });
  });

  return {
    sets,
    entries,
    totalEnds,
    totalSets,
    hasNestedBrackets,
    truncated,
  };
}

/**
 * Expand the full treadling plan (including repeat sets, partial repeats,
 * nested brackets, and non-repeating sections) into both set summaries and a flat
 * 0-based list of cumulative pick entries for "Now weaving".
 */
export function buildWeavingTreadlingPlan({
  picks = [],
  weftPicks = 0,
  colors = [],
  manualBrackets = [],
  plan = null,
  shuttleByPick = null,
}) {
  const baseCount = Math.max(0, Math.round(num(weftPicks) || picks.length || colors.length || 0));
  if (!baseCount) {
    return {
      sets: [],
      entries: [],
      totalPicks: 0,
      totalSets: 0,
      hasNestedBrackets: false,
      truncated: false,
    };
  }

  const baseColors = Array.from({ length: baseCount }, (_, i) => colors[i] || '#e8b4c8');
  const expanded = expandBracketedSequence({
    length: baseCount,
    colors: baseColors,
    brackets: manualBrackets,
    repeatPlan: plan,
    unit: 'pick',
    direction: 'ltr-ttb',
  });

  const normalizedSets = expanded.sets.map((s) => {
    const lastTier = s.tiers?.[s.tiers.length - 1] || null;
    const outerTiers = s.tiers?.slice(0, -1) || [];
    const isPartial = lastTier?.kind === 'project-partial';
    const isNonRepeating = s.kind === 'section' && lastTier?.kind !== 'bracket';
    const setLabel = isNonRepeating
      ? 'Non-Repeating Set'
      : isPartial
        ? 'Partial Repeat'
        : lastTier?.rep && lastTier?.count
          ? `Set ${lastTier.rep} of ${lastTier.count}`
          : 'Set 1 of 1';
    const outerContext = outerTiers
      .map((t) => (t.kind === 'project-full' ? `Repeat ${t.tierLabel}` : t.tierLabel))
      .join(' · ');

    return {
      id: s.id,
      setLabel,
      outerContext,
      isNonRepeating,
      isPartial,
      picks: s.indices.map((pickIdx, i) => ({
        basePickIndex: pickIdx,
        draftPickNumber: pickIdx + 1,
        treadles: Array.isArray(picks[pickIdx]) ? picks[pickIdx] : [],
        color: s.threadColors[i] || baseColors[pickIdx] || '#e8b4c8',
        shuttleStep: shuttleByPick?.[pickIdx] || null,
      })),
    };
  });

  const totalPicks = normalizedSets.reduce((sum, s) => sum + s.picks.length, 0);
  const totalSets = normalizedSets.length;
  const sets = [];
  const entries = [];
  let globalCursor = 1;

  normalizedSets.forEach((setItem, sIdx) => {
    const setLength = setItem.picks.length;
    if (!setLength) return;
    const startGlobal = globalCursor;
    const endGlobal = globalCursor + setLength - 1;
    const startIndex = entries.length;
    const hasNextSet = sIdx < totalSets - 1;
    const hasPrevSet = sIdx > 0;

    sets.push({
      id: setItem.id,
      setIndex: sIdx,
      setLabel: setItem.setLabel,
      outerContext: setItem.outerContext,
      isNonRepeating: setItem.isNonRepeating,
      isPartial: setItem.isPartial,
      setLength,
      startGlobal,
      endGlobal,
      startIndex,
    });

    setItem.picks.forEach((pick, pIdx) => {
      const globalNumber = globalCursor++;
      const pickInSet = pIdx + 1;
      const treadleLabel = pick.treadles.length ? `Treadle ${pick.treadles.join('+')}` : 'No treadle';
      const contextText = `Pick ${globalNumber} of ${totalPicks} • ${setItem.setLabel} (Pick ${pickInSet} of ${setLength})`;
      const inSetReadout = pick.treadles.length
        ? `${treadleLabel} • Pick ${pickInSet} of ${setLength}`
        : `Pick ${pickInSet} of ${setLength}`;

      entries.push({
        globalIndex: entries.length,
        globalNumber,
        totalPicks,
        setIndex: sIdx,
        totalSets,
        setLabel: setItem.setLabel,
        outerContext: setItem.outerContext,
        isNonRepeating: setItem.isNonRepeating,
        isPartial: setItem.isPartial,
        pickInSet,
        setLength,
        contextText,
        inSetReadout,
        treadleLabel,
        basePickIndex: pick.basePickIndex,
        draftPickNumber: pick.draftPickNumber,
        treadles: pick.treadles,
        color: pick.color,
        shuttleStep: pick.shuttleStep,
        isFirstInSet: pIdx === 0,
        isEndOfSet: pIdx === setLength - 1,
        hasNextSet,
        hasPrevSet,
      });
    });
  });

  return {
    sets,
    entries,
    totalPicks,
    totalSets,
    hasNestedBrackets: expanded.hasNestedBrackets,
    truncated: expanded.truncated,
  };
}


