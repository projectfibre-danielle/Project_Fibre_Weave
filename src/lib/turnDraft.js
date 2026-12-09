// Pure draft transformation: mirror the entire visual draft horizontally,
// then rotate it 90° counterclockwise three times (equal to 90° clockwise).

function createBoolGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(false));
}

function createNumGrid(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(0));
}

function mirrorMatrix(matrix) {
  return matrix.map((row) => [...row].reverse());
}

function rotateMatrixCCW(matrix) {
  const rows = matrix.length;
  const cols = matrix[0]?.length || 0;
  if (!rows || !cols) return [];
  return Array.from({ length: cols }, (_, r) =>
    Array.from({ length: rows }, (_, c) => matrix[c][cols - 1 - r])
  );
}

function rotateThreeTimesCCW(matrix) {
  return rotateMatrixCCW(rotateMatrixCCW(rotateMatrixCCW(matrix)));
}

function rotateBrackets(brackets = [], count = 0) {
  return (brackets || []).map((b, idx) => {
    const start = Math.max(0, Math.min(count - 1, Number(b.start ?? 0)));
    const end = Math.max(start, Math.min(count - 1, Number(b.end ?? 0)));
    return {
      ...b,
      id: b.id || `brk_turn_${Date.now()}_${idx}`,
      start,
      end,
      count: Math.max(1, Math.round(Number(b.count) || 1)),
    };
  });
}

/**
 * Preview resulting dimensions before transforming so the confirmation dialog
 * can clearly warn if shaft and treadle counts will change.
 */
export function previewTurnedDimensions(draft) {
  const oldShafts = draft.shafts || 4;
  const oldTreadles = draft.treadles || 6;
  const oldWarpEnds = draft.warpEnds || 24;
  const oldWeftPicks = draft.weftPicks || 24;

  // Multi-treadle picks collapse distinct treadle combinations into single shafts
  const hasMultiTreadlePick = (draft.treadling || []).some(
    (row) => (row || []).filter(Boolean).length > 1
  );

  let nextShafts = oldTreadles;
  if (hasMultiTreadlePick) {
    const signatures = new Set();
    for (let p = 0; p < oldWeftPicks; p++) {
      const pressed = [];
      for (let t = 0; t < oldTreadles; t++) {
        if (draft.treadling?.[p]?.[t]) pressed.push(t);
      }
      if (pressed.length > 0) signatures.add(pressed.join(','));
    }
    nextShafts = Math.max(2, signatures.size || oldTreadles);
  }

  return {
    shafts: Math.min(16, Math.max(2, nextShafts)),
    treadles: Math.min(18, Math.max(2, oldShafts)),
    warpEnds: oldWeftPicks,
    weftPicks: oldWarpEnds,
    exceedsMaxShafts: nextShafts > 16,
  };
}

/**
 * Turn an entire weaving draft by:
 * 1. Taking the full 4-quadrant visual draft and mirroring it left-to-right.
 * 2. Rotating the mirrored 4-quadrant layout 90° counterclockwise three times.
 * 3. Recalculating shafts, treadles, warpEnds, and weftPicks to match.
 */
export function turnDraftState(draft, { countermarch = false } = {}) {
  const shafts = draft.shafts || 4;
  const treadles = draft.treadles || 6;
  const warpEnds = draft.warpEnds || 24;
  const weftPicks = draft.weftPicks || 24;

  // Build the exact 4 visual matrices shown in DraftLayout:
  // Top-left: Threading (rows = S-1..0, cols = W-1..0 right-to-left)
  const vThreading = Array.from({ length: shafts }, (_, r) => {
    const s = shafts - 1 - r;
    return Array.from({ length: warpEnds }, (_, c) => {
      const e = warpEnds - 1 - c;
      return Boolean(draft.threading?.[e]?.[s]);
    });
  });

  // Top-right: Tie-up (rows = S-1..0, cols = 0..T-1)
  const vTieUp = Array.from({ length: shafts }, (_, r) => {
    const s = shafts - 1 - r;
    return Array.from({ length: treadles }, (_, t) => Boolean(draft.tieUp?.[t]?.[s]));
  });

  const vTieUpStates = Array.from({ length: shafts }, (_, r) => {
    const s = shafts - 1 - r;
    return Array.from({ length: treadles }, (_, t) => draft.tieUpStates?.[t]?.[s] || 0);
  });

  // Bottom-right: Treadling (rows = 0..P-1, cols = 0..T-1)
  const vTreadling = Array.from({ length: weftPicks }, (_, p) =>
    Array.from({ length: treadles }, (_, t) => Boolean(draft.treadling?.[p]?.[t]))
  );

  // Step 1: Mirror the entire 2x2 visual layout left-to-right
  const mTieUp = mirrorMatrix(vTieUp);
  const mTieUpStates = mirrorMatrix(vTieUpStates);
  const mThreading = mirrorMatrix(vThreading);
  const mTreadling = mirrorMatrix(vTreadling);

  // Step 2: Rotate the mirrored 2x2 visual layout 90° counterclockwise three times
  // Under 3x CCW (= 90° CW):
  // - Mirrored Treadling (bottom-left) rotates into Top-Left -> New Threading
  // - Mirrored Tie-up (top-left) rotates into Top-Right -> New Tie-up
  // - Mirrored Threading (top-right) rotates into Bottom-Right -> New Treadling
  const rThreading = rotateThreeTimesCCW(mTreadling); // size: T rows x P cols
  const rTieUp = rotateThreeTimesCCW(mTieUp); // size: T rows x S cols
  const rTieUpStates = rotateThreeTimesCCW(mTieUpStates); // size: T rows x S cols
  const rTreadling = rotateThreeTimesCCW(mThreading); // size: W rows x S cols

  const rawShafts = rThreading.length; // T
  const rawTreadles = rTieUp[0]?.length || shafts; // S
  const newWarpEnds = rThreading[0]?.length || weftPicks; // P
  const newWeftPicks = rTreadling.length || warpEnds; // W

  // Convert visual Threading (rows = rawShafts-1..0, cols = newWarpEnds-1..0) -> draft.threading[end][shaft]
  const rawDraftThreading = Array.from({ length: newWarpEnds }, (_, e) => {
    const c = newWarpEnds - 1 - e;
    return Array.from({ length: rawShafts }, (_, s) => {
      const r = rawShafts - 1 - s;
      return Boolean(rThreading[r]?.[c]);
    });
  });

  // Convert visual Tie-up -> draft.tieUp[treadle][shaft]
  const rawDraftTieUp = Array.from({ length: rawTreadles }, (_, t) =>
    Array.from({ length: rawShafts }, (_, s) => {
      const r = rawShafts - 1 - s;
      return Boolean(rTieUp[r]?.[t]);
    })
  );

  const rawDraftTieUpStates = Array.from({ length: rawTreadles }, (_, t) =>
    Array.from({ length: rawShafts }, (_, s) => {
      const r = rawShafts - 1 - s;
      return rTieUpStates[r]?.[t] || 0;
    })
  );

  // Convert visual Treadling -> draft.treadling[pick][treadle]
  const rawDraftTreadling = Array.from({ length: newWeftPicks }, (_, p) =>
    Array.from({ length: rawTreadles }, (_, t) => Boolean(rTreadling[p]?.[t]))
  );

  // Resolve any warp end that has >1 shaft marked (which happens when turning a multi-treadle draft):
  // map each distinct multi-shaft pattern to a dedicated single shaft so threading stays loom-valid.
  const hasMultiShaftEnd = rawDraftThreading.some((row) => row.filter(Boolean).length > 1);

  let finalShafts = rawShafts;
  let finalThreading = rawDraftThreading;
  let finalTieUp = rawDraftTieUp;
  let finalTieUpStates = rawDraftTieUpStates;

  if (hasMultiShaftEnd) {
    const patternToShaft = new Map();
    const shaftSources = [];

    finalThreading = rawDraftThreading.map((row) => {
      const activeIndices = [];
      row.forEach((v, idx) => {
        if (v) activeIndices.push(idx);
      });
      if (!activeIndices.length) return [];
      const key = activeIndices.join(',');
      if (!patternToShaft.has(key)) {
        patternToShaft.set(key, shaftSources.length);
        shaftSources.push(activeIndices);
      }
      return key;
    });

    finalShafts = Math.min(16, Math.max(2, shaftSources.length));

    finalThreading = finalThreading.map((key) => {
      const row = Array(finalShafts).fill(false);
      if (typeof key === 'string') {
        const idx = patternToShaft.get(key);
        if (idx !== undefined && idx < finalShafts) {
          row[idx] = true;
        }
      }
      return row;
    });

    finalTieUp = Array.from({ length: rawTreadles }, (_, t) =>
      Array.from({ length: finalShafts }, (_, newS) => {
        const sources = shaftSources[newS];
        if (!sources) return false;
        return sources.some((oldS) => Boolean(rawDraftTieUp[t]?.[oldS]));
      })
    );

    finalTieUpStates = Array.from({ length: rawTreadles }, (_, t) =>
      Array.from({ length: finalShafts }, (_, newS) => {
        const sources = shaftSources[newS];
        if (!sources) return 0;
        const states = sources.map((oldS) => rawDraftTieUpStates[t]?.[oldS] || 0);
        if (states.some((v) => v === 1)) return 1;
        if (states.some((v) => v === 2)) return 2;
        return 0;
      })
    );
  }

  // Clamp shaft & treadle grids cleanly to valid bounds (shafts [2..16], treadles [2..18])
  finalShafts = Math.min(16, Math.max(2, finalShafts));
  const finalTreadles = Math.min(18, Math.max(2, rawTreadles));

  const clampedThreading = Array.from({ length: newWarpEnds }, (_, e) =>
    Array.from({ length: finalShafts }, (_, s) => Boolean(finalThreading[e]?.[s]))
  );

  const clampedTieUp = Array.from({ length: finalTreadles }, (_, t) =>
    Array.from({ length: finalShafts }, (_, s) => Boolean(finalTieUp[t]?.[s]))
  );

  const clampedTieUpStates = Array.from({ length: finalTreadles }, (_, t) =>
    Array.from({ length: finalShafts }, (_, s) => {
      const val = finalTieUpStates[t]?.[s];
      if (countermarch) return val || (clampedTieUp[t][s] ? 1 : 0);
      return clampedTieUp[t][s] ? 1 : 0;
    })
  );

  const clampedTreadling = Array.from({ length: newWeftPicks }, (_, p) =>
    Array.from({ length: finalTreadles }, (_, t) => Boolean(rawDraftTreadling[p]?.[t]))
  );

  // Swap warp & weft colors cleanly along the same mirror + 3x CCW path
  const newWarpColors = Array.from(
    { length: newWarpEnds },
    (_, p) => draft.weftColors?.[p] || '#e8b4c8'
  );
  const newWeftColors = Array.from(
    { length: newWeftPicks },
    (_, e) => draft.warpColors?.[e] || '#2d1f3d'
  );

  return {
    shafts: finalShafts,
    treadles: finalTreadles,
    warpEnds: newWarpEnds,
    weftPicks: newWeftPicks,
    threading: clampedThreading,
    tieUp: clampedTieUp,
    tieUpStates: clampedTieUpStates,
    treadling: clampedTreadling,
    treadleLayers: Array(finalTreadles).fill('T'),
    warpColors: newWarpColors,
    weftColors: newWeftColors,
    threadingBrackets: rotateBrackets(draft.treadlingBrackets, newWarpEnds),
    treadlingBrackets: rotateBrackets(draft.threadingBrackets, newWeftPicks),
  };
}
