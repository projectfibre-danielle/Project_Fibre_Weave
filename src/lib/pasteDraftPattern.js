// A tap chooses the starting end/pick/treadle, not a new shaft/treadle origin.
export default function pasteDraftPattern({ grid, clipboard, row, col, horizontal = false, direction = 1 }) {
  const assignments = clipboard?.assignments;
  if (!assignments?.length || !grid.length) {
    return { error: 'Select and copy a pattern first.' };
  }
  const source = clipboard.source;
  const start = horizontal ? col : row;
  const last = start + direction * (assignments.length - 1);
  if (start < 0 || start >= grid.length || last < 0 || last >= grid.length) {
    if (source === 'threading') return { error: 'There are not enough warp ends to the left for the whole copied pattern.' };
    if (source === 'tieup') return { error: 'There are not enough treadles to the right for the whole copied pattern.' };
    return { error: 'There are not enough weft picks below for the whole copied pattern.' };
  }
  const positions = grid[0].length;
  // A treadle's assignment is a set of shafts; ends and picks carry a single one.
  const shaftSets = assignments.map(assignment => (Array.isArray(assignment) ? assignment : assignment >= 0 ? [assignment] : []));
  if (shaftSets.some(shafts => shafts.some(shaft => shaft >= positions))) {
    return { error: source === 'treadling'
      ? 'The copied pattern uses a treadle that is not in this draft.'
      : 'The copied pattern uses a shaft that is not in this draft.' };
  }
  const next = [...grid];
  shaftSets.forEach((shafts, offset) => {
    const cells = Array(positions).fill(false);
    shafts.forEach(shaft => { cells[shaft] = true; });
    // Blank selected steps replace existing marks too, without shortening the copy.
    next[start + direction * offset] = cells;
  });
  return { grid: next };
}
