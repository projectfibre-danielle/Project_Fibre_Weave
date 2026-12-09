/**
 * Shared drawdown computation supporting:
 * - Standard full drawdown
 * - Double Width split drawdown: Top (T) in top-right, Bottom (B) in bottom-left
 * - Fold: Left | Right edge tracking (opposite side automatically treated as Selvedge)
 * - Sequential shuttle travel reading (e.g., T, B, B, T and B, T, T, B across Selvedge -> Fold & Fold -> Selvedge)
 * - Rising Shaft (jack), Sinking Shaft, Countermarch (O/X), and Multi-Treadle modes
 */

export function normalizeTreadleLayers(treadleLayers = [], treadles = 0) {
  return Array.from({ length: Math.max(0, treadles) }, (_, t) =>
    treadleLayers?.[t] === 'B' ? 'B' : 'T'
  );
}

export function normalizeFoldSide(foldSide) {
  return foldSide === 'right' ? 'right' : 'left';
}

export function getDoubleWidthEdges(foldSide = 'left') {
  const normalized = normalizeFoldSide(foldSide);
  const selvedgeSide = normalized === 'left' ? 'right' : 'left';
  return {
    foldSide: normalized,
    selvedgeSide,
    leftLabel: normalized === 'left' ? 'Fold' : 'Selvedge',
    rightLabel: normalized === 'left' ? 'Selvedge' : 'Fold',
  };
}

export function describeShuttleStep({ from, to, foldSide = 'left', inverted = false }) {
  const normalized = normalizeFoldSide(foldSide);
  const goingToFold = from === 'selvedge' && to === 'fold';
  // Left Fold / Right Selvedge: Selvedge -> Fold travels Right -> Left; Fold -> Selvedge travels Left -> Right.
  // Right Fold / Left Selvedge: Selvedge -> Fold travels Left -> Right; Fold -> Selvedge travels Right -> Left.
  // When a layer is unfolded across the fold (inverted = true), its Fold and Selvedge edges swap horizontally.
  let direction =
    normalized === 'left'
      ? goingToFold
        ? 'rtl'
        : 'ltr'
      : goingToFold
        ? 'ltr'
        : 'rtl';
  if (inverted) {
    direction = direction === 'ltr' ? 'rtl' : 'ltr';
  }
  const arrow = direction === 'ltr' ? '→' : '←';
  const route = goingToFold ? 'Selvedge → Fold' : 'Fold → Selvedge';
  const shortRoute = goingToFold ? 'S→F' : 'F→S';
  return { from, to, direction, arrow, route, shortRoute };
}

function resolveThreadingShaft(threadingRow) {
  if (!Array.isArray(threadingRow)) return -1;
  for (let s = 0; s < threadingRow.length; s++) {
    if (threadingRow[s]) return s;
  }
  return -1;
}

/**
 * Determine which shafts belong to the Top (T) layer from treadles assigned 'T'
 * and the current tie-up, preserving layer membership when switching between
 * Rising Shaft and Sinking Shaft modes.
 */
export function resolveTopLayerShafts({
  threading = [],
  tieUp = [],
  tieUpStates = [],
  shafts = 0,
  treadles = 0,
  treadleLayers = [],
  sinkingShaft = false,
  countermarch = false,
}) {
  const layers = normalizeTreadleLayers(treadleLayers, treadles);
  const topTreadles = [];
  const bottomTreadles = [];
  layers.forEach((layer, t) => {
    if (layer === 'B') bottomTreadles.push(t);
    else topTreadles.push(t);
  });

  if (bottomTreadles.length === 0) {
    // No treadles assigned to Bottom yet: keep all shafts visible.
    return {
      filterActive: false,
      layers,
      topTreadles,
      bottomTreadles,
      topShafts: new Set(Array.from({ length: shafts }, (_, s) => s)),
    };
  }

  if (topTreadles.length === 0) {
    return {
      filterActive: true,
      layers,
      topTreadles,
      bottomTreadles,
      topShafts: new Set(),
    };
  }

  if (countermarch) {
    // On a countermarch loom, Top (T) treadles lift (1 = 'O') only Top-layer shafts
    // and sink (2 = 'X') all Bottom-layer shafts.
    const topShafts = new Set();
    for (let s = 0; s < shafts; s++) {
      if (topTreadles.some((t) => tieUpStates?.[t]?.[s] === 1)) {
        topShafts.add(s);
      }
    }
    return { filterActive: true, layers, topTreadles, bottomTreadles, topShafts };
  }

  const threadedShafts = new Set();
  for (let e = 0; e < threading.length; e++) {
    const s = resolveThreadingShaft(threading[e]);
    if (s >= 0) threadedShafts.add(s);
  }
  const activeShafts = threadedShafts.size > 0
    ? threadedShafts
    : new Set(Array.from({ length: shafts }, (_, s) => s));

  const tiedByTop = new Set();
  for (const s of activeShafts) {
    if (topTreadles.some((t) => !!tieUp[t]?.[s])) {
      tiedByTop.add(s);
    }
  }

  if (!sinkingShaft) {
    return {
      filterActive: true,
      layers,
      topTreadles,
      bottomTreadles,
      topShafts: tiedByTop,
    };
  }

  // Sinking Shaft compatibility:
  // 1) If user switched from a Rising tie-up (where Bottom shafts are left blank on T treadles),
  //    tiedByTop already isolates the Top shafts cleanly, so toggling Rising <-> Sinking
  //    never flips Top vs Bottom layers.
  // 2) If user natively authored a Sinking tie-up (where every Bottom shaft is marked/sunk
  //    on ALL T treadles so tiedByTop covers every active shaft), Top shafts are the ones
  //    left untied (lifted) on at least one T treadle.
  if (tiedByTop.size > 0 && tiedByTop.size < activeShafts.size) {
    return {
      filterActive: true,
      layers,
      topTreadles,
      bottomTreadles,
      topShafts: tiedByTop,
    };
  }

  const untiedByTop = new Set();
  for (const s of activeShafts) {
    if (topTreadles.some((t) => !tieUp[t]?.[s])) {
      untiedByTop.add(s);
    }
  }

  const topShafts =
    untiedByTop.size > 0 && untiedByTop.size < activeShafts.size ? untiedByTop : tiedByTop;

  return { filterActive: true, layers, topTreadles, bottomTreadles, topShafts };
}

/**
 * Compute sequential shuttle travel across active Double Width picks:
 * Pick 0 enters at the open Selvedge and travels Selvedge -> Fold;
 * Pick 1 returns Fold -> Selvedge; Pick 2 travels Selvedge -> Fold; etc.
 * Matches both T, B, B, T and B, T, T, B sequences cleanly relative to foldSide.
 */
export function computePickShuttleSequence({
  treadling = [],
  treadleLayers = [],
  weftPicks = 0,
  treadles = 0,
  foldSide = 'left',
}) {
  const effectiveTreadles = treadles || treadleLayers.length || treadling?.[0]?.length || 0;
  const layers = normalizeTreadleLayers(treadleLayers, effectiveTreadles);
  const normalizedFoldSide = normalizeFoldSide(foldSide);
  const edges = getDoubleWidthEdges(normalizedFoldSide);

  let shuttleAt = 'selvedge';
  const byPick = {};
  const sequence = [];

  for (let pick = 0; pick < weftPicks; pick++) {
    const pressed = [];
    const row = treadling[pick] || [];
    for (let t = 0; t < Math.max(effectiveTreadles, row.length); t++) {
      if (row[t]) pressed.push(t);
    }
    if (pressed.length === 0) continue;

    const hasTop = pressed.some((t) => layers[t] !== 'B');
    const hasBottom = pressed.some((t) => layers[t] === 'B');

    if (hasTop && hasBottom) {
      const topFrom = shuttleAt;
      const topTo = topFrom === 'selvedge' ? 'fold' : 'selvedge';
      shuttleAt = topTo;
      const topEntry = {
        pick,
        layer: 'T',
        ...describeShuttleStep({ from: topFrom, to: topTo, foldSide: normalizedFoldSide }),
      };

      const botFrom = shuttleAt;
      const botTo = botFrom === 'selvedge' ? 'fold' : 'selvedge';
      shuttleAt = botTo;
      const botEntry = {
        pick,
        layer: 'B',
        ...describeShuttleStep({ from: botFrom, to: botTo, foldSide: normalizedFoldSide }),
      };

      byPick[pick] = {
        ...topEntry,
        layer: 'T+B',
        top: topEntry,
        bottom: botEntry,
      };
      sequence.push(topEntry, botEntry);
    } else {
      const layer = hasBottom ? 'B' : 'T';
      const from = shuttleAt;
      const to = from === 'selvedge' ? 'fold' : 'selvedge';
      shuttleAt = to;

      const entry = {
        pick,
        layer,
        ...describeShuttleStep({ from, to, foldSide: normalizedFoldSide }),
      };
      byPick[pick] = entry;
      sequence.push(entry);
    }
  }

  return {
    foldSide: normalizedFoldSide,
    edges,
    byPick,
    sequence,
  };
}

/**
 * Compute drawdown grid cells and split Top (T) / Bottom (B) layer data.
 * When doubleWidth is active and at least one treadle is assigned 'B',
 * returns separate `top` (Top-Right) and `bottom` (Bottom-Left) grids,
 * `edges` (`Fold` / `Selvedge`), and sequential `shuttlePaths` per pick.
 */
export function computeDrawdownData({
  threading = [],
  tieUp = [],
  tieUpStates = [],
  treadling = [],
  warpEnds = 0,
  weftPicks = 0,
  shafts = 0,
  treadles = 0,
  sinkingShaft = false,
  countermarch = false,
  doubleWidth = false,
  treadleLayers = [],
  foldSide = 'left',
  mirror = false,
}) {
  const effectiveShafts =
    shafts || tieUp?.[0]?.length || threading?.[0]?.length || 0;
  const effectiveTreadles =
    treadles || tieUp?.length || treadling?.[0]?.length || 0;

  const normalizedFoldSide = normalizeFoldSide(foldSide);
  const edges = getDoubleWidthEdges(normalizedFoldSide);

  const baseEndOrder = Array.from({ length: warpEnds }, (_, col) =>
    mirror ? warpEnds - 1 - col : col
  );
  const allPicks = Array.from({ length: weftPicks }, (_, pick) => pick);

  const pressedByPick = (pick) => {
    const pressed = [];
    const len = treadling[pick]?.length || effectiveTreadles;
    for (let t = 0; t < len; t++) {
      if (treadling[pick]?.[t]) pressed.push(t);
    }
    return pressed;
  };

  const evaluateLayerRow = (layerPressed, endList) => {
    if (countermarch) {
      const hasExplicitLift = endList.some((end) => {
        const s = resolveThreadingShaft(threading[end]);
        return s >= 0 && layerPressed.some((t) => tieUpStates?.[t]?.[s] === 1);
      });
      const hasExplicitSink = endList.some((end) => {
        const s = resolveThreadingShaft(threading[end]);
        return s >= 0 && layerPressed.some((t) => tieUpStates?.[t]?.[s] === 2);
      });
      return endList.map((end) => {
        const shaft = resolveThreadingShaft(threading[end]);
        if (shaft < 0) return false;
        const lifted = layerPressed.some((t) => tieUpStates?.[t]?.[shaft] === 1);
        const sunk = layerPressed.some((t) => tieUpStates?.[t]?.[shaft] === 2);
        if (hasExplicitLift) return lifted;
        if (hasExplicitSink) return !sunk;
        return false;
      });
    }

    return endList.map((end) => {
      const shaft = resolveThreadingShaft(threading[end]);
      if (shaft < 0 || layerPressed.length === 0) return false;
      const tied = layerPressed.some((t) => !!tieUp[t]?.[shaft]);
      return sinkingShaft ? !tied : tied;
    });
  };

  const buildRows = (pickList, endList) =>
    pickList.map((pick) => evaluateLayerRow(pressedByPick(pick), endList));

  const shuttlePlan = doubleWidth
    ? computePickShuttleSequence({
        treadling,
        treadleLayers,
        weftPicks,
        treadles: effectiveTreadles,
        foldSide: normalizedFoldSide,
      })
    : { foldSide: normalizedFoldSide, edges, byPick: {}, sequence: [] };

  if (doubleWidth && effectiveTreadles > 0) {
    const resolved = resolveTopLayerShafts({
      threading,
      tieUp,
      tieUpStates,
      shafts: effectiveShafts,
      treadles: effectiveTreadles,
      treadleLayers,
      sinkingShaft,
      countermarch,
    });

    if (resolved.filterActive) {
      const topEndIndices = baseEndOrder.filter((end) => {
        const shaft = resolveThreadingShaft(threading[end]);
        return shaft >= 0 && resolved.topShafts.has(shaft);
      });
      // Orient the bottom-left layer unfolded across the fold by reversing its warp ends
      // relative to baseEndOrder so patterns like 2/2 twill houndstooth connect across the fold.
      const bottomEndIndices = baseEndOrder
        .filter((end) => {
          const shaft = resolveThreadingShaft(threading[end]);
          return shaft >= 0 && !resolved.topShafts.has(shaft);
        })
        .reverse();

      const topPickIndices = [];
      const bottomPickIndices = [];
      const topRows = [];
      const bottomRows = [];
      const topShuttlePaths = [];
      const bottomShuttlePaths = [];
      const splitShuttleSequence = [];

      let shuttleAt = 'selvedge';
      const advanceShuttle = (pick, layer) => {
        const from = shuttleAt;
        const to = from === 'selvedge' ? 'fold' : 'selvedge';
        shuttleAt = to;
        return {
          pick,
          layer,
          ...describeShuttleStep({
            from,
            to,
            foldSide: normalizedFoldSide,
            inverted: layer === 'B',
          }),
        };
      };

      for (const pick of allPicks) {
        const pressed = pressedByPick(pick);
        if (pressed.length === 0) continue;
        // Route T-assigned treadles strictly to Top layer and B-assigned treadles
        // strictly to Bottom layer; mixed multi-treadle picks advance each layer's
        // shuttle pass independently so Top and Bottom shuttle metadata stays accurate.
        const topPressed = pressed.filter((t) => resolved.layers[t] !== 'B');
        const bottomPressed = pressed.filter((t) => resolved.layers[t] === 'B');
        if (topPressed.length > 0 && bottomPressed.length > 0) {
          const topStep = advanceShuttle(pick, 'T');
          topPickIndices.push(pick);
          topRows.push(evaluateLayerRow(topPressed, topEndIndices));
          topShuttlePaths.push(topStep);
          splitShuttleSequence.push(topStep);

          const bottomStep = advanceShuttle(pick, 'B');
          bottomPickIndices.push(pick);
          bottomRows.push(evaluateLayerRow(bottomPressed, bottomEndIndices));
          bottomShuttlePaths.push(bottomStep);
          splitShuttleSequence.push(bottomStep);
        } else if (topPressed.length > 0) {
          const step = advanceShuttle(pick, 'T');
          topPickIndices.push(pick);
          topRows.push(evaluateLayerRow(topPressed, topEndIndices));
          topShuttlePaths.push(step);
          splitShuttleSequence.push(step);
        } else if (bottomPressed.length > 0) {
          const step = advanceShuttle(pick, 'B');
          bottomPickIndices.push(pick);
          bottomRows.push(evaluateLayerRow(bottomPressed, bottomEndIndices));
          bottomShuttlePaths.push(step);
          splitShuttleSequence.push(step);
        }
      }

      return {
        rows: topRows,
        endIndices: topEndIndices,
        pickIndices: topPickIndices,
        filtered: true,
        foldSide: normalizedFoldSide,
        edges,
        shuttleSequence: splitShuttleSequence,
        top: {
          rows: topRows,
          endIndices: topEndIndices,
          pickIndices: topPickIndices,
          shuttlePaths: topShuttlePaths,
        },
        bottom: {
          rows: bottomRows,
          endIndices: bottomEndIndices,
          pickIndices: bottomPickIndices,
          shuttlePaths: bottomShuttlePaths,
        },
      };
    }
  }

  const fullRows = buildRows(allPicks, baseEndOrder);
  return {
    rows: fullRows,
    endIndices: baseEndOrder,
    pickIndices: allPicks,
    filtered: false,
    foldSide: normalizedFoldSide,
    edges,
    shuttleSequence: shuttlePlan.sequence,
    top: {
      rows: fullRows,
      endIndices: baseEndOrder,
      pickIndices: allPicks,
      shuttlePaths: allPicks.map((pick) => shuttlePlan.byPick[pick]).filter(Boolean),
    },
    bottom: {
      rows: [],
      endIndices: [],
      pickIndices: [],
      shuttlePaths: [],
    },
  };
}
