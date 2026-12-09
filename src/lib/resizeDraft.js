function createEmptyBoolGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(false));
}

function createEmptyNumberGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(0));
}

function createColorArray(count, color) {
  return Array(count).fill(color);
}

/**
 * Resize any warp-indexed array using the editor's right-to-left mapping:
 * - Index 0 is Warp End 1 (rightmost visual column next to Tie-Up).
 * - Index `length - 1` is the leftmost visual column.
 * Keeping indices `0 .. common - 1` anchored and adding/removing at the end of
 * the array inserts/removes columns strictly on the visual LEFT side without
 * shifting existing warp threads left.
 */
function resizeWarpArray(source, nextCount, createDefaultItem) {
  const arr = Array.isArray(source) ? source : [];
  const common = Math.min(nextCount, arr.length);
  const next = new Array(nextCount);
  for (let e = 0; e < common; e++) {
    next[e] = arr[e];
  }
  for (let e = common; e < nextCount; e++) {
    next[e] = createDefaultItem(e);
  }
  return next;
}

/**
 * Single helper for every warp thread count change across the editor.
 * Resizes `threading`, `warpColors`, `threadingBrackets`, and `sleyPlan` (when present)
 * identically so existing threads stay anchored on the right and additions/removals
 * happen strictly at the end of the warp arrays (visual leftmost columns).
 */
export function resizeWarpCount(
  draft,
  newWarpCount,
  { defaultWarpColor = '#2d1f3d' } = {}
) {
  const targetEnds = Math.max(1, Math.round(Number(newWarpCount) || draft?.warpEnds || 24));
  const shaftCount = Math.max(1, draft?.shafts || draft?.threading?.[0]?.length || 4);

  const threading = resizeWarpArray(
    draft?.threading,
    targetEnds,
    () => Array(shaftCount).fill(false)
  ).map((row) =>
    Array.from({ length: shaftCount }, (_, s) => Boolean(row?.[s]))
  );

  const warpColors = resizeWarpArray(
    draft?.warpColors,
    targetEnds,
    () => defaultWarpColor
  ).map((color) => color || defaultWarpColor);

  const threadingBrackets = (draft?.threadingBrackets || [])
    .filter((b) => Number(b.start ?? 0) < targetEnds)
    .map((b) => ({
      ...b,
      start: Math.max(0, Number(b.start ?? 0)),
      end: Math.min(Number(b.end ?? 0), targetEnds - 1),
    }))
    .filter((b) => b.end >= b.start);

  const next = {
    ...draft,
    warpEnds: targetEnds,
    threading,
    warpColors,
    threadingBrackets,
  };

  if (Array.isArray(draft?.sleyPlan)) {
    next.sleyPlan = resizeWarpArray(draft.sleyPlan, targetEnds, () => null);
  }

  return next;
}

/**
 * Resize a weaving draft while preserving:
 * - Warp ends via `resizeWarpCount` (anchored at end 0 / rightmost visual column,
 *   so adding/removing warp ends occurs strictly at the leftmost visual edge).
 * - Treadling & weft colors anchored at pick 0 (topmost visual row),
 *   so adding/removing weft picks occurs strictly at the bottommost visual edge.
 */
export function resizeDraftState(
  draft,
  { shafts, treadles, warpEnds, weftPicks },
  { defaultWarpColor = '#2d1f3d', defaultWeftColor = '#e8b4c8' } = {}
) {
  const warpResized = resizeWarpCount(draft, warpEnds, { defaultWarpColor });

  const commonPicks = Math.min(weftPicks, draft.weftPicks || 0);
  const commonShafts = Math.min(shafts, draft.shafts || 0);
  const commonTreadles = Math.min(treadles, draft.treadles || 0);

  const threading = warpResized.threading.map((row) => {
    const resizedRow = Array(shafts).fill(false);
    for (let s = 0; s < commonShafts; s++) {
      resizedRow[s] = Boolean(row?.[s]);
    }
    return resizedRow;
  });

  const tieUp = createEmptyBoolGrid(treadles, shafts);
  const tieUpStates = createEmptyNumberGrid(treadles, shafts);
  const treadling = createEmptyBoolGrid(weftPicks, treadles);
  const treadleLayers = Array(treadles).fill('T');
  const weftColors = createColorArray(weftPicks, defaultWeftColor);

  for (let t = 0; t < commonTreadles; t++) {
    treadleLayers[t] = draft.treadleLayers?.[t] === 'B' ? 'B' : 'T';
    for (let s = 0; s < commonShafts; s++) {
      tieUp[t][s] = draft.tieUp?.[t]?.[s] || false;
      tieUpStates[t][s] = draft.tieUpStates?.[t]?.[s] || (draft.tieUp?.[t]?.[s] ? 1 : 0);
    }
  }

  // Treadling & weftColors run top-to-bottom (pick 0 = top, pick = weftPicks - 1 = bottom).
  // Keeping 0..commonPicks-1 anchored adds/removes strictly at the bottommost edge.
  for (let p = 0; p < commonPicks; p++) {
    for (let t = 0; t < commonTreadles; t++) {
      treadling[p][t] = draft.treadling?.[p]?.[t] || false;
    }
    weftColors[p] = draft.weftColors?.[p] || defaultWeftColor;
  }

  const treadlingBrackets = (draft.treadlingBrackets || [])
    .filter((b) => Number(b.start ?? 0) < weftPicks)
    .map((b) => ({
      ...b,
      start: Math.max(0, Number(b.start ?? 0)),
      end: Math.min(Number(b.end ?? 0), weftPicks - 1),
    }))
    .filter((b) => b.end >= b.start);

  return {
    ...warpResized,
    shafts,
    treadles,
    weftPicks,
    threading,
    tieUp,
    tieUpStates,
    treadling,
    treadleLayers,
    weftColors,
    treadlingBrackets,
  };
}
