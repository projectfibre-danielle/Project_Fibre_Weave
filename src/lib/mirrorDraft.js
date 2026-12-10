function reverseBrackets(brackets = [], total = 0) {
  if (!Array.isArray(brackets) || total <= 0) return Array.isArray(brackets) ? brackets : [];
  return brackets.map((b) => {
    const start = Math.max(0, Math.min(total - 1, Number(b.start ?? 0)));
    const end = Math.max(start, Math.min(total - 1, Number(b.end ?? 0)));
    return {
      ...b,
      start: total - 1 - end,
      end: total - 1 - start,
    };
  });
}

/**
 * Mirror (reverse in place) selected draft axes without rotating the draft
 * or altering shaft tie-ups / countermarch mappings.
 */
export function mirrorDraftParts(
  draft,
  { warpColors = false, threading = false, weftColors = false, treadling = false } = {}
) {
  if (!draft) return draft;
  const warpEnds = draft.warpEnds || draft.threading?.length || 0;
  const weftPicks = draft.weftPicks || draft.treadling?.length || 0;

  return {
    ...draft,
    warpColors: warpColors
      ? [...(draft.warpColors || [])].reverse()
      : draft.warpColors,
    threading: threading
      ? [...(draft.threading || [])].reverse().map((row) => [...row])
      : draft.threading,
    threadingBrackets: threading
      ? reverseBrackets(draft.threadingBrackets, warpEnds)
      : draft.threadingBrackets,
    weftColors: weftColors
      ? [...(draft.weftColors || [])].reverse()
      : draft.weftColors,
    treadling: treadling
      ? [...(draft.treadling || [])].reverse().map((row) => [...row])
      : draft.treadling,
    treadlingBrackets: treadling
      ? reverseBrackets(draft.treadlingBrackets, weftPicks)
      : draft.treadlingBrackets,
  };
}
