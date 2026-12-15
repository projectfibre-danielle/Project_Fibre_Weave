import { useState, useCallback } from 'react';
import copyDraftPattern from '@/lib/copyDraftPattern';

// mode: null | 'selecting' | 'selected' | 'pasting'
export default function useCopyPaste() {
  const [mode, setMode] = useState(null);
  const [source, setSource] = useState(null); // 'threading' | 'treadling'
  const [clipboard, setClipboard] = useState(null); // Ordered shaft/treadle assignments, including blank steps
  const [selection, setSelection] = useState(null); // { r1, c1, r2, c2 }

  const startSelect = useCallback((gridType) => {
    setMode('selecting');
    setSource(gridType);
    setSelection(null);
    setClipboard(null);
  }, []);

  const cancel = useCallback(() => {
    setMode(null);
    setSource(null);
    setSelection(null);
    setClipboard(null);
  }, []);

  const onSelectStart = useCallback((r, c) => {
    setSource(prev => prev); // keep source
    setSelection({ r1: r, c1: c, r2: r, c2: c });
  }, []);

  const onSelectMove = useCallback((r, c) => {
    setSelection(prev => prev ? { ...prev, r2: r, c2: c } : null);
  }, []);

  const onSelectEnd = useCallback(() => {
    setMode('selected');
  }, []);

  const copySelection = useCallback((data, gridType, colors = null) => {
    if (!selection) return;
    setClipboard(copyDraftPattern({ grid: data, selection, source: gridType, colors }));
    setSelection(null);
    setMode('pasting');
  }, [selection]);

  // Leave paste or selection mode while keeping any copied pattern on the clipboard
  const exitPaste = useCallback(() => {
    setMode(null);
    setSource(null);
    setSelection(null);
  }, []);

  // Arm pasting with whatever is on the clipboard
  const startPaste = useCallback(() => {
    if (!clipboard) return;
    setMode('pasting');
  }, [clipboard]);

  return {
    mode,
    source,
    clipboard,
    selection,
    startSelect,
    cancel,
    onSelectStart,
    onSelectMove,
    onSelectEnd,
    copySelection,
    startPaste,
    exitPaste,
    setSource,
  };
}
