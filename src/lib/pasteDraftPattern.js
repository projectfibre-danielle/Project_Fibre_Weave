// A tap chooses the starting end/pick/treadle, not a new shaft/treadle origin.
export default function pasteDraftPattern({
  grid = [],
  colors = null,
  clipboard,
  row,
  col,
  horizontal = false,
  direction = 1,
}) {
  const assignments = clipboard?.assignments;
  if (!assignments?.length || !Array.isArray(grid) || !grid.length) {
    return { error: 'Select and copy a pattern first.' };
  }
  const source = clipboard.source;
  const start = horizontal ? col : row;
  if (!Number.isInteger(start) || start < 0 || start >= grid.length) {
    if (source === 'threading') return { error: 'Tap a warp end inside the threading grid to paste.' };
    if (source === 'tieup') return { error: 'Tap a treadle inside the tie-up grid to paste.' };
    return { error: 'Tap a weft pick inside the treadling grid to paste.' };
  }
  const positions = Array.isArray(grid[0]) ? grid[0].length : 0;
  // A treadle's assignment is a set of shafts; ends and picks carry a single one.
  const shaftSets = assignments.map(assignment => (Array.isArray(assignment) ? assignment : assignment >= 0 ? [assignment] : []));
  const copiedColors = Array.isArray(clipboard?.colors) ? clipboard.colors : null;
  const inBounds = [];
  let clamped = false;
  for (let offset = 0; offset < shaftSets.length; offset++) {
    const target = start + direction * offset;
    if (target < 0 || target >= grid.length) {
      clamped = true;
      continue;
    }
    if (shaftSets[offset].some(shaft => shaft < 0 || shaft >= positions)) {
      return { error: source === 'treadling'
        ? 'The copied pattern uses a treadle that is not in this draft.'
        : 'The copied pattern uses a shaft that is not in this draft.' };
    }
    const color = copiedColors && offset < copiedColors.length ? copiedColors[offset] : null;
    inBounds.push({ target, shafts: shaftSets[offset], color });
  }
  const next = [...grid];
  const nextColors = Array.isArray(colors) ? [...colors] : null;
  inBounds.forEach(({ target, shafts, color }) => {
    const cells = Array(positions).fill(false);
    shafts.forEach(shaft => { cells[shaft] = true; });
    // Blank selected steps replace existing marks too, without shortening the copy.
    next[target] = cells;
    if (nextColors && target >= 0 && target < nextColors.length && typeof color === 'string' && color) {
      nextColors[target] = color;
    }
  });
  return { grid: next, colors: nextColors, clamped };
}
