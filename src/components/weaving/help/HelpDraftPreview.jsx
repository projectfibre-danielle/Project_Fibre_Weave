import React from 'react';
import MiniGrid from './MiniGrid';
import MiniColorBar from './MiniColorBar';
import MiniDrawdown from './MiniDrawdown';
import { ombreColors, marledColors } from '@/lib/yarnEffects';

const SHAFTS = 4;
const TREADLES = 4;
const ENDS = 16;
const PICKS = 16;
const CELL = 10;

const WARP_COLOR = '#2d1f3d';
const WEFT_COLOR = '#e8b4c8';

// A 2/2 twill: straight threading, point-threaded tie-up, straight treadling.
const THREADING = Array.from({ length: ENDS }, (_, e) =>
  Array.from({ length: SHAFTS }, (_, s) => s === e % SHAFTS)
);
const TIE_UP = Array.from({ length: TREADLES }, (_, t) =>
  Array.from({ length: SHAFTS }, (_, s) => s === t || s === (t + 1) % SHAFTS)
);
const TREADLING = Array.from({ length: PICKS }, (_, p) =>
  Array.from({ length: TREADLES }, (_, t) => t === p % TREADLES)
);

// Display order matches the editor: shaft 1 sits on the bottom row.
const THREADING_VIEW = Array.from({ length: SHAFTS }, (_, r) =>
  Array.from({ length: ENDS }, (_, e) => THREADING[e][SHAFTS - 1 - r])
);
const TIE_UP_VIEW = Array.from({ length: SHAFTS }, (_, r) =>
  Array.from({ length: TREADLES }, (_, t) => TIE_UP[t][SHAFTS - 1 - r])
);

// Same maths as the editor's drawdown.
const DRAWDOWN = Array.from({ length: PICKS }, (_, pick) => {
  const treadle = TREADLING[pick].findIndex(Boolean);
  return Array.from({ length: ENDS }, (_, end) => {
    const shaft = THREADING[end].findIndex(Boolean);
    return shaft >= 0 && treadle >= 0 && !!TIE_UP[treadle][shaft];
  });
});

const WARP_COLORS = Array(ENDS).fill(WARP_COLOR);
const WEFT_COLORS = Array(PICKS).fill(WEFT_COLOR);

// The yarn figure uses the same generators the editor uses.
const OMBRE_WARP = ombreColors(WARP_COLOR, WEFT_COLOR, ENDS);
const MARLED_WEFT = marledColors(WARP_COLOR, WEFT_COLOR, PICKS);

function Region({ label, active = false, faded = false, children }) {
  return (
    <div className={faded ? 'opacity-25' : ''}>
      {label && (
        <span className="block text-[9px] font-heading font-bold uppercase tracking-wider text-muted-foreground mb-0.5">
          {label}
        </span>
      )}
      <div className={active ? 'rounded-md ring-2 ring-primary ring-offset-2 ring-offset-card' : ''}>
        {children}
      </div>
    </div>
  );
}

export default function HelpDraftPreview({ highlight = 'none' }) {
  const isBars = highlight === 'bars';
  const isCopy = highlight === 'copy';
  const isYarn = highlight === 'yarn';
  const anyHighlight = isBars || isCopy;

  // In the yarn figure the warp is ombré and the weft marled, so the same
  // drawdown maths shows both effects on the cloth.
  const warpColors = isYarn ? OMBRE_WARP : WARP_COLORS;
  const weftColors = isYarn ? MARLED_WEFT : WEFT_COLORS;

  const faded = (active) => anyHighlight && !active;

  return (
    <div className="rounded-2xl border border-border bg-muted/40 p-3">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-[10px] font-heading font-bold uppercase tracking-wider text-muted-foreground">
          {isYarn ? 'Ombré warp · marled weft' : '2/2 twill · 4 shafts'}
        </span>
        {isBars && (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-heading font-semibold text-primary">
            paint the two colour bars
          </span>
        )}
        {isYarn && (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-heading font-semibold text-primary">
            two colours per yarn
          </span>
        )}
        {isCopy && (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-heading font-semibold text-primary">
            select · copy · paste
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1 w-max">
        <div className="flex gap-1 items-end">
          <Region
            label="Threading"
            active={isCopy}
            faded={faded(isCopy)}
          >
            <MiniGrid
              data={THREADING_VIEW}
              onColor="hsl(280 20% 20%)"
              cell={CELL}
              selection={isCopy ? { r0: 0, c0: 4, r1: SHAFTS - 1, c1: 7 } : null}
            />
          </Region>
          <Region label="Tie-up" faded={faded(false)}>
            <MiniGrid data={TIE_UP_VIEW} onColor="hsl(330 60% 65%)" cell={CELL} />
          </Region>
        </div>

        <Region
          label={isYarn ? 'Warp — ombré' : 'Warp colours'}
          active={isBars || isYarn}
          faded={faded(isBars)}
        >
          <MiniColorBar colors={warpColors} cell={CELL} />
        </Region>

        <div className="flex gap-1 items-start">
          <Region label="Drawdown" faded={faded(false)}>
            <MiniDrawdown
              data={DRAWDOWN}
              warpColors={warpColors}
              weftColors={weftColors}
              cell={CELL}
            />
          </Region>
          <Region label="Treadling" active={isCopy} faded={faded(isCopy)}>
            <MiniGrid
              data={TREADLING}
              onColor="hsl(270 40% 50%)"
              cell={CELL}
              selection={isCopy ? { r0: 0, c0: 0, r1: 3, c1: TREADLES - 1 } : null}
            />
          </Region>
          <Region
            label={isYarn ? 'Weft — marled' : 'Weft'}
            active={isBars || isYarn}
            faded={faded(isBars)}
          >
            <MiniColorBar colors={weftColors} direction="vertical" cell={CELL} />
          </Region>
        </div>
      </div>
    </div>
  );
}
