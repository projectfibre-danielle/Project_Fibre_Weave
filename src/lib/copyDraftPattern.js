// Store the selected ends/picks/treadles in weaving order, with their original assignments.
export default function copyDraftPattern({ grid, selection, source = 'treadling' }) {
  const rMin = Math.min(selection.r1, selection.r2);
  const rMax = Math.max(selection.r1, selection.r2);
  const cMin = Math.min(selection.c1, selection.c2);
  const cMax = Math.max(selection.c1, selection.c2);
  const horizontal = source !== 'treadling';
  const count = horizontal ? cMax - cMin + 1 : rMax - rMin + 1;
  // Threading reads right to left; the tie-up reads left to right.
  const first = source === 'threading' ? cMax : horizontal ? cMin : rMin;
  const step = source === 'threading' ? -1 : 1;
  const assignments = Array.from({ length: count }, (_, offset) => {
    // A whole end/pick/treadle is copied, not just marks inside the dragged band.
    const row = grid[first + step * offset] || [];
    if (source === 'tieup') {
      // A treadle can lift several shafts, so the whole shaft set travels with it.
      return row.reduce((shafts, active, shaft) => (active ? [...shafts, shaft] : shafts), []);
    }
    if (source === 'treadling') {
      // A pick can lift several treadles when the loom allows it, so the whole set travels with it.
      return row.reduce((treadles, active, treadle) => (active ? [...treadles, treadle] : treadles), []);
    }
    return row.findIndex(active => active);
  });
  return { assignments, source };
}
