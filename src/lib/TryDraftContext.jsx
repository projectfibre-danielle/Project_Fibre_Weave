import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { buildDemoDraft } from '@/lib/demoDraft';
import { normalizeTreadleLayers } from '@/lib/drawdown';
import { DEFAULT_DEMO_SETT_PRESETS, normalizeSettPreset } from '@/lib/tartanSett';

const TryDraftContext = createContext(null);

function createInitialSnapshot() {
  const demo = buildDemoDraft();
  return {
    title: demo.title,
    notes: demo.notes,
    state: demo.state,
    projectNotes: demo.projectNotes,
    sinkingShaft: false,
    countermarch: false,
    multipleTreadles: false,
    activeWarpColor: demo.state?.warpColors?.[0] || '#5b3a63',
    activeWeftColor: demo.state?.weftColors?.[0] || '#f7ece1',
    settPresets: DEFAULT_DEMO_SETT_PRESETS.map((p) => normalizeSettPreset(p)).filter(Boolean),
  };
}

function createInitialCompanionState() {
  return {
    warping: { position: 0, reedSize: null },
    weaving: { position: 0, reedSize: null },
    stickyDraft: false,
    showTreadlingColumn: false,
    pinTreadlingColumn: true,
    heddlesOnShaft: {},
    warpSetStep: 0,
    weftSetStep: 0,
  };
}

export function TryDraftProvider({ children }) {
  const [snapshot, setSnapshot] = useState(createInitialSnapshot);
  const [companionState, setCompanionState] = useState(createInitialCompanionState);

  const updateSnapshot = useCallback((nextOrUpdater) => {
    setSnapshot((prev) =>
      typeof nextOrUpdater === 'function'
        ? nextOrUpdater(prev)
        : { ...prev, ...nextOrUpdater }
    );
  }, []);

  const updateTryProjectNotes = useCallback((patch) => {
    if (!patch || typeof patch !== 'object') return;
    setSnapshot((prev) => ({
      ...prev,
      projectNotes: {
        ...prev.projectNotes,
        ...patch,
      },
    }));
  }, []);

  const updateCompanionState = useCallback((patchOrUpdater) => {
    setCompanionState((prev) =>
      typeof patchOrUpdater === 'function'
        ? patchOrUpdater(prev)
        : { ...prev, ...patchOrUpdater }
    );
  }, []);

  const updateCompanionSession = useCallback((kind, patch) => {
    if (kind !== 'warping' && kind !== 'weaving') return;
    setCompanionState((prev) => ({
      ...prev,
      [kind]: {
        ...prev[kind],
        ...patch,
      },
    }));
  }, []);

  const resetTryDraft = useCallback(() => {
    setSnapshot(createInitialSnapshot());
    setCompanionState(createInitialCompanionState());
  }, []);

  const tryCompanionDraft = useMemo(() => {
    const s = snapshot.state || {};
    const pn = snapshot.projectNotes || {};
    const shafts = s.shafts || 4;
    const treadles = s.treadles || 6;
    const warpEnds = s.warpEnds || s.warpColors?.length || 24;
    const weftPicks = s.weftPicks || s.weftColors?.length || 24;

    return {
      id: 'try-demo',
      title: snapshot.title || 'Point Twill Scarf (Demo)',
      notes: snapshot.notes || '',
      shafts,
      treadles,
      warp_ends: warpEnds,
      weft_picks: weftPicks,
      threading: s.threading || [],
      tie_up: s.tieUp || [],
      countermarch_tie_up: s.tieUpStates || [],
      treadling: s.treadling || [],
      treadle_layers: normalizeTreadleLayers(s.treadleLayers, treadles),
      warp_colors: s.warpColors || [],
      weft_colors: s.weftColors || [],
      threading_brackets: s.threadingBrackets || [],
      treadling_brackets: s.treadlingBrackets || [],
      sinking_shaft: Boolean(snapshot.sinkingShaft),
      countermarch: Boolean(snapshot.countermarch),
      multiple_treadles: Boolean(snapshot.multipleTreadles),
      ...pn,
    };
  }, [snapshot]);

  const value = useMemo(
    () => ({
      snapshot,
      tryCompanionDraft,
      companionState,
      updateSnapshot,
      updateTryProjectNotes,
      updateCompanionState,
      updateCompanionSession,
      resetTryDraft,
    }),
    [
      snapshot,
      tryCompanionDraft,
      companionState,
      updateSnapshot,
      updateTryProjectNotes,
      updateCompanionState,
      updateCompanionSession,
      resetTryDraft,
    ]
  );

  return (
    <TryDraftContext.Provider value={value}>
      {children}
    </TryDraftContext.Provider>
  );
}

export function useTryDraft() {
  const ctx = useContext(TryDraftContext);
  if (!ctx) {
    throw new Error('useTryDraft must be used within a TryDraftProvider');
  }
  return ctx;
}
