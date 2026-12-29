import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const DiagnosticContext = createContext({
  viewDiagnostics: null,
  setViewDiagnostics: () => {},
});

export function DiagnosticProvider({ children }) {
  const [viewDiagnostics, setViewDiagnosticsState] = useState(null);

  const setViewDiagnostics = useCallback((next) => {
    setViewDiagnosticsState(next || null);
  }, []);

  return (
    <DiagnosticContext.Provider value={{ viewDiagnostics, setViewDiagnostics }}>
      {children}
    </DiagnosticContext.Provider>
  );
}

export function useDiagnosticContext() {
  return useContext(DiagnosticContext);
}

/**
 * Publishes strictly non-sensitive view/draft metadata while a workspace route is mounted
 * (view label, shaft/treadle/end/pick counts, double-width state, demo mode).
 */
export function usePublishDiagnostics(payload) {
  const { setViewDiagnostics } = useDiagnosticContext();
  const active = Boolean(payload);
  const viewLabel = payload?.viewLabel || '';
  const shafts = payload?.shafts ?? null;
  const treadles = payload?.treadles ?? null;
  const warpEnds = payload?.warpEnds ?? null;
  const weftPicks = payload?.weftPicks ?? null;
  const doubleWidth = Boolean(payload?.doubleWidth);
  const demoMode = Boolean(payload?.demoMode);

  useEffect(() => {
    if (!active) {
      setViewDiagnostics(null);
      return;
    }
    setViewDiagnostics({
      viewLabel,
      shafts,
      treadles,
      warpEnds,
      weftPicks,
      doubleWidth,
      demoMode,
    });
  }, [active, viewLabel, shafts, treadles, warpEnds, weftPicks, doubleWidth, demoMode, setViewDiagnostics]);

  useEffect(() => () => setViewDiagnostics(null), [setViewDiagnostics]);
}
