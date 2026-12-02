import { useState, useCallback, useRef } from 'react';

export default function useUndoRedo(initialState) {
  const [state, setState] = useState(initialState);
  const historyRef = useRef([JSON.stringify(initialState)]);
  const indexRef = useRef(0);

  const pushState = useCallback((newState) => {
    const serialized = JSON.stringify(newState);
    const history = historyRef.current;
    // Trim future states
    history.splice(indexRef.current + 1);
    history.push(serialized);
    if (history.length > 50) history.shift();
    indexRef.current = history.length - 1;
    setState(newState);
  }, []);

  const undo = useCallback(() => {
    if (indexRef.current > 0) {
      indexRef.current -= 1;
      const prev = JSON.parse(historyRef.current[indexRef.current]);
      setState(prev);
      return prev;
    }
    return null;
  }, []);

  const redo = useCallback(() => {
    if (indexRef.current < historyRef.current.length - 1) {
      indexRef.current += 1;
      const next = JSON.parse(historyRef.current[indexRef.current]);
      setState(next);
      return next;
    }
    return null;
  }, []);

  const canUndo = indexRef.current > 0;
  const canRedo = indexRef.current < historyRef.current.length - 1;

  return { state, pushState, undo, redo, canUndo, canRedo, setState };
}
