import React from 'react';
import DraftLayout from '@/components/weaving/DraftLayout';
import { ombreColors } from '@/lib/yarnEffects';

const SHAFTS = 4;
const TREADLES = 6;
const ENDS = 32;
const PICKS = 28;
const THREADING_SEQ = [0, 1, 2, 3, 2, 1];
const TIE_UP = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];

const noop = () => {};

function buildSampleDraft() {
  const threading = Array.from({ length: ENDS }, (_, e) => {
    const row = Array(SHAFTS).fill(false);
    row[THREADING_SEQ[(ENDS - 1 - e) % THREADING_SEQ.length]] = true;
    return row;
  });
  const tieUp = TIE_UP.map((tiedShafts) => {
    const row = Array(SHAFTS).fill(false);
    tiedShafts.forEach((s) => { row[s] = true; });
    return row;
  });
  const treadling = Array.from({ length: PICKS }, (_, p) => {
    const row = Array(TREADLES).fill(false);
    row[p % TREADLES] = true;
    return row;
  });
  return {
    shafts: SHAFTS,
    treadles: TREADLES,
    warpEnds: ENDS,
    weftPicks: PICKS,
    threading,
    tieUp,
    treadling,
    warpColors: ombreColors('#5b3a63', '#e8b4c8', ENDS),
    weftColors: Array(PICKS).fill('#f7ece1'),
  };
}

// The grids are drawn in the same display order the editor uses.
function buildDisplay(draft) {
  const threadingDisplay = Array.from({ length: draft.shafts }, () => Array(draft.warpEnds).fill(false));
  for (let e = 0; e < draft.warpEnds; e++) {
    for (let s = 0; s < draft.shafts; s++) {
      threadingDisplay[draft.shafts - 1 - s][e] = draft.threading[e]?.[s] || false;
    }
  }
  const tieUpDisplay = Array.from({ length: draft.shafts }, () => Array(draft.treadles).fill(false));
  for (let t = 0; t < draft.treadles; t++) {
    for (let s = 0; s < draft.shafts; s++) {
      tieUpDisplay[draft.shafts - 1 - s][t] = draft.tieUp[t]?.[s] || false;
    }
  }
  return { threadingDisplay, tieUpDisplay };
}

export default function SampleDraftPreview() {
  const draft = buildSampleDraft();
  const { threadingDisplay, tieUpDisplay } = buildDisplay(draft);
  const cp = {
    mode: null,
    source: null,
    clipboard: null,
    selection: null,
    setSource: noop,
    onSelectStart: noop,
    onSelectMove: noop,
    onSelectEnd: noop,
  };

  return (
    <DraftLayout
      draft={draft}
      threadingDisplay={threadingDisplay}
      tieUpDisplay={tieUpDisplay}
      cp={cp}
      eraserMode={false}
      zoom={1}
      barMode="paint"
      sinkingShaft={false}
      onToggleSinkingShaft={noop}
      onThreadingToggle={noop}
      onTieUpToggle={noop}
      onTreadlingToggle={noop}
      onThreadingPaste={noop}
      onTieUpPaste={noop}
      onTreadlingPaste={noop}
      onWarpColorChange={noop}
      onWeftColorChange={noop}
      onPaintRange={noop}
      forExport
    />
  );
}
