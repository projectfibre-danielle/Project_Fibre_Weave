import { useState, useCallback } from 'react';

// mode: null | 'snipping' | 'pasting'
export default function useSnipPaste() {
  const [mode, setMode] = useState(null); // null = off, 'snipping', 'pasting'
  const [snipSource, setSnipSource] = useState(null); // 'threading' | 'treadling'
  const [clipboard, setClipboard] = useState(null); // 2D boolean array
  const [selection, setSelection] = useState(null); // { r1, c1, r2, c2 } during drag

  const startSnip = useCallback((gridType) => {
    setMode('snipping');
    setSnipSource(gridType);
    setSelection(null);
    setClipboard(null);
  }, []);

  const setSource = useCallback((src) => {
    setSnipSource(src);
  }, []);

  const cancelSnip = useCallback(() => {
    setMode(null);
    setSnipSource(null);
    setSelection(null);
    setClipboard(null);
  }, []);

  // Called when user starts drag in the grid
  const onSnipMouseDown = useCallback((r, c) => {
    setSelection({ r1: r, c1: c, r2: r, c2: c });
  }, []);

  const onSnipMouseEnter = useCallback((r, c) => {
    setSelection(prev => prev ? { ...prev, r2: r, c2: c } : null);
  }, []);

  // Called when drag ends — copies data from grid
  const onSnipMouseUp = useCallback((data) => {
    setSelection(prev => {
      if (!prev) return null;
      const rMin = Math.min(prev.r1, prev.r2);
      const rMax = Math.max(prev.r1, prev.r2);
      const cMin = Math.min(prev.c1, prev.c2);
      const cMax = Math.max(prev.c1, prev.c2);
      const copied = [];
      for (let r = rMin; r <= rMax; r++) {
        const row = [];
        for (let c = cMin; c <= cMax; c++) {
          row.push(!!data[r]?.[c]);
        }
        copied.push(row);
      }
      // Use setTimeout to batch state updates outside this callback
      setTimeout(() => {
        setClipboard(copied);
        setMode('pasting');
      }, 0);
      return null;
    });
  }, []);

  // Returns a new grid after pasting clipboard at (r, c) as top-left
  const paste = useCallback((data, r, c) => {
    if (!clipboard) return data;
    const next = data.map(row => [...row]);
    for (let dr = 0; dr < clipboard.length; dr++) {
      for (let dc = 0; dc < clipboard[dr].length; dc++) {
        const tr = r + dr;
        const tc = c + dc;
        if (tr < next.length && tc < next[0].length) {
          next[tr][tc] = clipboard[dr][dc];
        }
      }
    }
    return next;
  }, [clipboard]);

  return {
    mode,
    snipSource,
    clipboard,
    selection,
    startSnip,
    cancelSnip,
    setSource,
    onSnipMouseDown,
    onSnipMouseEnter,
    onSnipMouseUp,
    paste,
  };
}
