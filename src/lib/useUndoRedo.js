import { useState, useCallback, useRef } from 'react';

const MAX_HISTORY_ENTRIES = 50;
// Keep undo history comfortably under ~4 MB even for large 600x600 drafts.
const MAX_HISTORY_BYTES = 4 * 1024 * 1024;

export default function useUndoRedo(initialState) {
  const [state, setRawState] = useState(initialState);
  const latestRef = useRef(initialState);
  const historyRef = useRef(null);
  const bytesRef = useRef(0);
  const indexRef = useRef(0);

  // Lazy one-time serialization so JSON.stringify never runs on every re-render.
  if (historyRef.current === null) {
    const initialSerialized = JSON.stringify(initialState);
    historyRef.current = [initialSerialized];
    bytesRef.current = initialSerialized.length;
    indexRef.current = 0;
  }

  const recordSerialized = useCallback((serialized) => {
    const history = historyRef.current;

    // Trim future redo states and update tracked byte size
    const removed = history.splice(indexRef.current + 1);
    for (let i = 0; i < removed.length; i += 1) {
      bytesRef.current -= removed[i].length;
    }

    // Avoid pushing duplicate identical snapshot back-to-back
    if (history.length > 0 && history[history.length - 1] === serialized) {
      indexRef.current = history.length - 1;
      return;
    }

    history.push(serialized);
    bytesRef.current += serialized.length;

    while (
      history.length > MAX_HISTORY_ENTRIES ||
      (history.length > 2 && bytesRef.current > MAX_HISTORY_BYTES)
    ) {
      const shifted = history.shift();
      bytesRef.current -= shifted ? shifted.length : 0;
    }

    indexRef.current = history.length - 1;
  }, []);

  const pushState = useCallback(
    (newStateOrUpdater) => {
      const next =
        typeof newStateOrUpdater === 'function'
          ? newStateOrUpdater(latestRef.current)
          : newStateOrUpdater;
      latestRef.current = next;
      recordSerialized(JSON.stringify(next));
      setRawState(next);
    },
    [recordSerialized]
  );

  // Live preview update without serializing or pushing to history (for drag strokes).
  const replaceState = useCallback((newStateOrUpdater) => {
    const next =
      typeof newStateOrUpdater === 'function'
        ? newStateOrUpdater(latestRef.current)
        : newStateOrUpdater;
    latestRef.current = next;
    setRawState(next);
  }, []);

  // Commit the latest state into undo history once a stroke finishes.
  const commitHistory = useCallback(
    (snapshot) => {
      const target = snapshot !== undefined ? snapshot : latestRef.current;
      recordSerialized(JSON.stringify(target));
      // Trigger a lightweight re-render only if needed so canUndo updates immediately
      setRawState((prev) => (prev === latestRef.current ? prev : latestRef.current));
    },
    [recordSerialized]
  );

  const setState = useCallback(
    (newStateOrUpdater) => {
      const next =
        typeof newStateOrUpdater === 'function'
          ? newStateOrUpdater(latestRef.current)
          : newStateOrUpdater;
      latestRef.current = next;
      const serialized = JSON.stringify(next);
      historyRef.current = [serialized];
      bytesRef.current = serialized.length;
      indexRef.current = 0;
      setRawState(next);
    },
    []
  );

  const undo = useCallback(() => {
    if (indexRef.current > 0) {
      indexRef.current -= 1;
      const prev = JSON.parse(historyRef.current[indexRef.current]);
      latestRef.current = prev;
      setRawState(prev);
      return prev;
    }
    return null;
  }, []);

  const redo = useCallback(() => {
    if (indexRef.current < historyRef.current.length - 1) {
      indexRef.current += 1;
      const next = JSON.parse(historyRef.current[indexRef.current]);
      latestRef.current = next;
      setRawState(next);
      return next;
    }
    return null;
  }, []);

  const canUndo = indexRef.current > 0;
  const canRedo = indexRef.current < historyRef.current.length - 1;

  return {
    state,
    pushState,
    replaceState,
    commitHistory,
    undo,
    redo,
    canUndo,
    canRedo,
    setState,
  };
}
