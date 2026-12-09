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

  const tiedByTop = new Set();
  for (let s = 0; s < shafts; s++) {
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
  //    on ALL T treadles so tiedByTop covers every threaded shaft), Top shafts are the ones
  //    left untied (lifted) on at least one T treadle.
  const activeCount = threadedShafts.size || shafts;
  if (tiedByTop.size > 0 && tiedByTop.size < activeCount) {
    return {
      filterActive: true,
      layers,
      topTreadles,
      bottomTreadles,
      topShafts: tiedByTop,
    };
  }

  const untiedByTop = new Set();
  for (let s = 0; s < shafts; s++) {
    if (topTreadles.some((t) => !tieUp[t]?.[s])) {
      untiedByTop.add(s);
    }
  }

  const topShafts =
    untiedByTop.size > 0 && untiedByTop.size < activeCount ? untiedByTop : tiedByTop;

  return { filterActive: true, layers, topTreadles, bottomTreadles, topShafts };
}

/**
 * Compute drawdown grid cells and filtered end/pick indices.
 * When doubleWidth is active and at least one treadle is assigned 'B',
 * only Top-layer picks and Top-layer warp ends are returned.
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

  let filterActive = false;
  let endIndices = baseEndOrder;
  let pickIndices = allPicks;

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
      filterActive = true;
      endIndices = baseEndOrder.filter((end) => {
        const shaft = resolveThreadingShaft(threading[end]);
        return shaft >= 0 && resolved.topShafts.has(shaft);
      });

      pickIndices = allPicks.filter((pick) => {
        const pressed = [];
        for (let t = 0; t < effectiveTreadles; t++) {
          if (treadling[pick]?.[t]) pressed.push(t);
        }
        if (pressed.length === 0) return false;
        // Multi-treadle compatibility: a Bottom pick in direct tie-up often lifts
        // Top treadles/shafts alongside a Bottom treadle. Any pick involving a
        // 'B' treadle belongs to the Bottom layer; Top picks use only 'T' treadles.
        const hasTop = pressed.some((t) => resolved.layers[t] === 'T');
        const hasBottom = pressed.some((t) => resolved.layers[t] === 'B');
        return hasTop && !hasBottom;
      });
    }
  }

  const rows = pickIndices.map((pick) => {
    const pressed = [];
    for (let t = 0; t < (treadling[pick]?.length || effectiveTreadles); t++) {
      if (treadling[pick]?.[t]) pressed.push(t);
    }

    return endIndices.map((end) => {
      const shaft = resolveThreadingShaft(threading[end]);
      const tied = shaft >= 0 && pressed.some((t) => !!tieUp[t]?.[shaft]);
      const lifted = shaft >= 0 && pressed.some((t) => tieUpStates?.[t]?.[shaft] === 1);
      return countermarch
        ? lifted
        : shaft >= 0 && pressed.length > 0 && (sinkingShaft ? !tied : tied);
    });
  });

  return {
    rows,
    endIndices,
    pickIndices,
    filtered: filterActive,
  };
}
