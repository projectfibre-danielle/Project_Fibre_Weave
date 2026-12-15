// Store the selected ends/picks/treadles in weaving order, with their original assignments and colors.
export default function copyDraftPattern({ grid = [], selection, source = 'treadling', colors = null }) {
  if (!selection || !Array.isArray(grid) || grid.length === 0) {
    return { assignments: [], source, colors: null };
  }
  const rMin = Math.min(selection.r1, selection.r2);
  const rMax = Math.max(selection.r1, selection.r2);
  const cMin = Math.min(selection.c1, selection.c2);
  const cMax = Math.max(selection.c1, selection.c2);
  const horizontal = source !== 'treadling';
  const count = Math.max(0, horizontal ? cMax - cMin + 1 : rMax - rMin + 1);
  // Threading reads right to left; the tie-up reads left to right.
  const first = source === 'threading' ? cMax : horizontal ? cMin : rMin;
  const step = source === 'threading' ? -1 : 1;
  const hasColors = Array.isArray(colors);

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
      assignments.push(row.findIndex(active => active));
    }

    if (hasColors) {
      const color = index >= 0 && index < colors.length ? colors[index] : null;
      copiedColors.push(typeof color === 'string' && color ? color : null);
    }
  }

  return { assignments, source, colors: copiedColors };
}
