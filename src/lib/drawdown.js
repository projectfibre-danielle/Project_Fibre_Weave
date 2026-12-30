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

export function describeShuttleStep({ from, to, foldSide = 'left' }) {
  const normalized = normalizeFoldSide(foldSide);
  const goingToFold = from === 'selvedge' && to === 'fold';
  // Left Fold / Right Selvedge: Selvedge -> Fold travels Right -> Left; Fold -> Selvedge travels Left -> Right.
  // Right Fold / Left Selvedge: Selvedge -> Fold travels Left -> Right; Fold -> Selvedge travels Right -> Left.
  const direction =
    normalized === 'left'
      ? goingToFold
        ? 'rtl'
        : 'ltr'
      : goingToFold
        ? 'ltr'
        : 'rtl';
  const arrow = direction === 'ltr' ? '→' : '←';
  const route = goingToFold ? `Selvedge ${arrow} Fold` : `Fold ${arrow} Selvedge`;
  const shortRoute = goingToFold ? `S${arrow}F` : `F${arrow}S`;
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

  const threadedShafts = new Set();
  for (let e = 0; e < threading.length; e++) {
    const s = resolveThreadingShaft(threading[e]);
    if (s >= 0) threadedShafts.add(s);
  }
  const activeShafts = threadedShafts.size > 0
    ? threadedShafts
    : new Set(Array.from({ length: shafts }, (_, s) => s));
  const activeList = Array.from(activeShafts);

  const isPartial = (set) => set.size > 0 && set.size < activeShafts.size;
  const complementOf = (set) => {
    const out = new Set();
    for (const s of activeList) {
      if (!set.has(s)) out.add(s);
    }
    return out;
  };

  if (countermarch) {
    // Ignore completely blank/unassigned treadles so they never skew "all T treadles" checks.
    const activeTop = topTreadles.filter((t) =>
      activeList.some((s) => tieUpStates?.[t]?.[s] === 1 || tieUpStates?.[t]?.[s] === 2)
    );
    const activeBottom = bottomTreadles.filter((t) =>
      activeList.some((s) => tieUpStates?.[t]?.[s] === 1 || tieUpStates?.[t]?.[s] === 2)
    );

    const liftedByTop = new Set();
    const liftedByBottom = new Set();
    const sunkByTop = new Set();
    for (const s of activeList) {
      if (activeTop.some((t) => tieUpStates?.[t]?.[s] === 1)) liftedByTop.add(s);
      if (activeBottom.some((t) => tieUpStates?.[t]?.[s] === 1)) liftedByBottom.add(s);
      if (activeTop.some((t) => tieUpStates?.[t]?.[s] === 2)) sunkByTop.add(s);
    }

    let topShafts = liftedByTop;
    if (isPartial(liftedByTop)) {
      topShafts = liftedByTop;
    } else if (liftedByTop.size === activeShafts.size && activeShafts.size > 0) {
      // On a countermarch loom, when T treadles lift ALL bottom shafts to clear the shed
      // plus alternating top shafts, the shafts NOT lifted on every T treadle belong to Top.
      const notLiftedByAllTop = new Set(
        activeList.filter((s) => activeTop.some((t) => tieUpStates?.[t]?.[s] !== 1))
      );
      if (isPartial(notLiftedByAllTop)) {
        topShafts = notLiftedByAllTop;
      } else if (isPartial(liftedByBottom)) {
        topShafts = complementOf(liftedByBottom);
      }
    } else if (liftedByTop.size === 0 && sunkByTop.size > 0) {
      // Fallback when T treadles only specify sinks (2 = 'X') and no explicit lifts (1 = 'O').
      if (isPartial(sunkByTop)) {
        topShafts = complementOf(sunkByTop);
      } else if (sunkByTop.size === activeShafts.size) {
        const notSunkByAllTop = new Set(
          activeList.filter((s) => activeTop.some((t) => tieUpStates?.[t]?.[s] !== 2))
        );
        if (isPartial(notSunkByAllTop)) {
          topShafts = notSunkByAllTop;
        }
      }
    }

    return { filterActive: true, layers, topTreadles, bottomTreadles, topShafts };
  }

  // Ignore completely blank/unassigned treadles when inspecting clearing shafts.
  const activeTop = topTreadles.filter((t) => activeList.some((s) => !!tieUp[t]?.[s]));
  const activeBottom = bottomTreadles.filter((t) => activeList.some((s) => !!tieUp[t]?.[s]));

  const tiedByTop = new Set();
  const tiedByBottom = new Set();
  for (const s of activeList) {
    if (activeTop.some((t) => !!tieUp[t]?.[s])) tiedByTop.add(s);
    if (activeBottom.some((t) => !!tieUp[t]?.[s])) tiedByBottom.add(s);
  }

  if (isPartial(tiedByTop)) {
    return {
      filterActive: true,
      layers,
      topTreadles,
      bottomTreadles,
      topShafts: tiedByTop,
    };
  }

  // Clearing-shaft compatibility for BOTH Rising and Sinking looms:
  // - Rising: when T treadles hold ALL bottom shafts UP to clear the shed plus alternating
  //   top shafts (e.g., after swapping T/B labels or ordering clearing treadles first),
  //   tiedByTop covers every active shaft; shafts NOT tied on every T treadle are the Top layer.
  // - Sinking: when T treadles sink ALL bottom shafts plus alternating top shafts,
  //   shafts untied (lifted) on at least one T treadle are the Top layer.
  // - If untiedByTop is still ambiguous while B treadles isolate a subset, use the complement.
  if (tiedByTop.size === activeShafts.size && activeShafts.size > 0) {
    const untiedByTop = new Set(
      activeList.filter((s) => activeTop.some((t) => !tieUp[t]?.[s]))
    );
    if (isPartial(untiedByTop)) {
      return {
        filterActive: true,
        layers,
        topTreadles,
        bottomTreadles,
        topShafts: untiedByTop,
      };
    }
    if (isPartial(tiedByBottom)) {
      return {
        filterActive: true,
        layers,
        topTreadles,
        bottomTreadles,
        topShafts: complementOf(tiedByBottom),
      };
    }
  }

  return { filterActive: true, layers, topTreadles, bottomTreadles, topShafts: tiedByTop };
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
    const layer = hasTop && hasBottom ? 'T+B' : hasBottom ? 'B' : 'T';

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
      const bottomEndIndices = baseEndOrder.filter((end) => {
        const shaft = resolveThreadingShaft(threading[end]);
        return shaft >= 0 && !resolved.topShafts.has(shaft);
      });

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
          }),
        };
      };

      for (const pick of allPicks) {
        const pressed = pressedByPick(pick);
        if (pressed.length === 0) continue;
        const topPressed = pressed.filter((t) => resolved.layers[t] !== 'B');
        const bottomPressed = pressed.filter((t) => resolved.layers[t] === 'B');
        const hasTop = topPressed.length > 0;
        const hasBottom = bottomPressed.length > 0;
        const layer = hasTop && hasBottom ? 'T+B' : hasBottom ? 'B' : 'T';
        const step = advanceShuttle(pick, layer);
        splitShuttleSequence.push(step);
        if (hasTop) {
          topPickIndices.push(pick);
          topRows.push(evaluateLayerRow(topPressed, topEndIndices));
          topShuttlePaths.push(step);
        }
        if (hasBottom) {
          bottomPickIndices.push(pick);
          bottomRows.push(evaluateLayerRow(bottomPressed, bottomEndIndices).map((val) => !val));
          bottomShuttlePaths.push(step);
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
