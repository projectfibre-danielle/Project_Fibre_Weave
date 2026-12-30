// Store the selected ends/picks/treadles/colors in weaving order, with their original assignments and colors.
export default function copyDraftPattern({ grid = [], selection, source = 'treadling', colors = null }) {
  const isColorSource = source === 'warpColors' || source === 'weftColors';
  if (!selection || (!isColorSource && (!Array.isArray(grid) || grid.length === 0))) {
    return { assignments: [], source, colors: null };
  }
  const rMin = Math.min(selection.r1, selection.r2);
  const rMax = Math.max(selection.r1, selection.r2);
  const cMin = Math.min(selection.c1, selection.c2);
  const cMax = Math.max(selection.c1, selection.c2);
  const horizontal = source !== 'treadling' && source !== 'weftColors';
  const count = Math.max(0, horizontal ? cMax - cMin + 1 : rMax - rMin + 1);
  // Threading and Warp colors read right to left; tie-up reads left to right; treadling & weft read top to bottom.
  const rightToLeft = source === 'threading' || source === 'warpColors';
  const first = rightToLeft ? cMax : horizontal ? cMin : rMin;
  const step = rightToLeft ? -1 : 1;
  const hasColors = Array.isArray(colors);

  if (isColorSource) {
    const copiedColors = [];
    for (let offset = 0; offset < count; offset++) {
      const index = first + step * offset;
      const color = hasColors && index >= 0 && index < colors.length ? colors[index] : null;
      copiedColors.push(typeof color === 'string' && color ? color : null);
    }
    return { assignments: [], source, colors: copiedColors };
  }

  const assignments = [];
  const copiedColors = hasColors ? [] : null;

  for (let offset = 0; offset < count; offset++) {
    const index = first + step * offset;
    // A whole end/pick/treadle is copied, not just marks inside the dragged band.
    const row = index >= 0 && index < grid.length && Array.isArray(grid[index]) ? grid[index] : [];
    if (source === 'tieup') {
      // A treadle can lift several shafts, so the whole shaft set travels with it.
      assignments.push(row.reduce((shafts, active, shaft) => (active ? [...shafts, shaft] : shafts), []));
    } else if (source === 'treadling') {
      // A pick can lift several treadles when the loom allows it, so the whole set travels with it.
      assignments.push(row.reduce((treadles, active, treadle) => (active ? [...treadles, treadle] : treadles), []));
    } else {
      assignments.push(row.findIndex((active) => active));
    }

    if (hasColors) {
      const color = index >= 0 && index < colors.length ? colors[index] : null;
      copiedColors.push(typeof color === 'string' && color ? color : null);
    }
  }

  return { assignments, source, colors: copiedColors };
}
