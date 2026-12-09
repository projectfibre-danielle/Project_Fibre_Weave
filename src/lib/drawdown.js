/**
 * Shared drawdown computation supporting:
 * - Standard full drawdown
 * - Double Width Top-Layer-Only drawdown (hiding Bottom-layer ends & picks)
 * - Rising Shaft (jack), Sinking Shaft, Countermarch (O/X), and Multi-Treadle modes
 */

export function normalizeTreadleLayers(treadleLayers = [], treadles = 0) {
  return Array.from({ length: Math.max(0, treadles) }, (_, t) =>
    treadleLayers?.[t] === 'B' ? 'B' : 'T'
  );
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
 * Compute drawdown grid cells and split Top (T) / Bottom (B) layer data.
 * When doubleWidth is active and at least one treadle is assigned 'B',
 * returns separate `top` (Top-Right) and `bottom` (Bottom-Left) grids
 * along with legacy `rows`/`endIndices`/`pickIndices` aliases for `top`.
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
  mirror = false,
}) {
  const effectiveShafts =
    shafts || tieUp?.[0]?.length || threading?.[0]?.length || 0;
  const effectiveTreadles =
    treadles || tieUp?.length || treadling?.[0]?.length || 0;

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

      for (const pick of allPicks) {
        const pressed = pressedByPick(pick);
        if (pressed.length === 0) continue;
        // Route T-assigned treadles strictly to Top layer and B-assigned treadles
        // strictly to Bottom layer; mixed multi-treadle picks contribute each layer's
        // assigned treadles to its own quadrant without dropping or duplicating either.
        const topPressed = pressed.filter((t) => resolved.layers[t] !== 'B');
        const bottomPressed = pressed.filter((t) => resolved.layers[t] === 'B');
        if (topPressed.length > 0) {
          topPickIndices.push(pick);
          topRows.push(evaluateLayerRow(topPressed, topEndIndices));
        }
        if (bottomPressed.length > 0) {
          bottomPickIndices.push(pick);
          bottomRows.push(evaluateLayerRow(bottomPressed, bottomEndIndices));
        }
      }

      return {
        rows: topRows,
        endIndices: topEndIndices,
        pickIndices: topPickIndices,
        filtered: true,
        top: {
          rows: topRows,
          endIndices: topEndIndices,
          pickIndices: topPickIndices,
        },
        bottom: {
          rows: bottomRows,
          endIndices: bottomEndIndices,
          pickIndices: bottomPickIndices,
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
    top: {
      rows: fullRows,
      endIndices: baseEndOrder,
      pickIndices: allPicks,
    },
    bottom: {
      rows: [],
      endIndices: [],
      pickIndices: [],
    },
  };
}
