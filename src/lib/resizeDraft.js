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
 * Resize a weaving draft while preserving:
 * - Threading & warp colors anchored at end 0 (rightmost visual column),
 *   so adding/removing warp ends occurs strictly at the leftmost visual edge.
 * - Treadling & weft colors anchored at pick 0 (topmost visual row),
 *   so adding/removing weft picks occurs strictly at the bottommost visual edge.
 */
export function resizeDraftState(
  draft,
  { shafts, treadles, warpEnds, weftPicks },
  { defaultWarpColor = '#2d1f3d', defaultWeftColor = '#e8b4c8' } = {}
) {
  const nextState = {
    shafts,
    treadles,
    warpEnds,
    weftPicks,
    threading: createEmptyBoolGrid(warpEnds, shafts),
    tieUp: createEmptyBoolGrid(treadles, shafts),
    tieUpStates: createEmptyNumberGrid(treadles, shafts),
    treadling: createEmptyBoolGrid(weftPicks, treadles),
    treadleLayers: Array(treadles).fill('T'),
    warpColors: createColorArray(warpEnds, defaultWarpColor),
    weftColors: createColorArray(weftPicks, defaultWeftColor),
    threadingBrackets: [],
    treadlingBrackets: [],
  };

  const commonEnds = Math.min(warpEnds, draft.warpEnds || 0);
  const commonPicks = Math.min(weftPicks, draft.weftPicks || 0);
  const commonShafts = Math.min(shafts, draft.shafts || 0);
  const commonTreadles = Math.min(treadles, draft.treadles || 0);

  // Threading & warpColors are mirrored right-to-left on display (end 0 = rightmost,
  // end = warpEnds - 1 = leftmost). Keeping 0..commonEnds-1 anchored adds/removes at leftmost edge.
  for (let e = 0; e < commonEnds; e++) {
    for (let s = 0; s < commonShafts; s++) {
      nextState.threading[e][s] = draft.threading?.[e]?.[s] || false;
    }
    nextState.warpColors[e] = draft.warpColors?.[e] || defaultWarpColor;
  }

  for (let t = 0; t < commonTreadles; t++) {
    nextState.treadleLayers[t] = draft.treadleLayers?.[t] === 'B' ? 'B' : 'T';
    for (let s = 0; s < commonShafts; s++) {
      nextState.tieUp[t][s] = draft.tieUp?.[t]?.[s] || false;
      nextState.tieUpStates[t][s] = draft.tieUpStates?.[t]?.[s] || (draft.tieUp?.[t]?.[s] ? 1 : 0);
    }
  }

  // Treadling & weftColors run top-to-bottom (pick 0 = top, pick = weftPicks - 1 = bottom).
  // Keeping 0..commonPicks-1 anchored adds/removes strictly at the bottommost edge.
  for (let p = 0; p < commonPicks; p++) {
    for (let t = 0; t < commonTreadles; t++) {
      nextState.treadling[p][t] = draft.treadling?.[p]?.[t] || false;
    }
    nextState.weftColors[p] = draft.weftColors?.[p] || defaultWeftColor;
  }

  nextState.threadingBrackets = (draft.threadingBrackets || [])
    .filter((b) => Number(b.start ?? 0) < warpEnds)
    .map((b) => ({
      ...b,
      start: Math.max(0, Number(b.start ?? 0)),
      end: Math.min(Number(b.end ?? 0), warpEnds - 1),
    }))
    .filter((b) => b.end >= b.start);

  nextState.treadlingBrackets = (draft.treadlingBrackets || [])
    .filter((b) => Number(b.start ?? 0) < weftPicks)
    .map((b) => ({
      ...b,
      start: Math.max(0, Number(b.start ?? 0)),
      end: Math.min(Number(b.end ?? 0), weftPicks - 1),
    }))
    .filter((b) => b.end >= b.start);

  return nextState;
}
