import React from 'react';
import { Check } from 'lucide-react';
import MiniGrid from './MiniGrid';
import MiniColorBar from './MiniColorBar';
import MiniDrawdown from './MiniDrawdown';
import { marledColors, ombreColors } from '@/lib/yarnEffects';

const SHAFTS = 4;
const TREADLES = 4;
const ENDS = 16;
const PICKS = 16;
const CELL = 10;

const WARP_COLOR = '#2d1f3d';
const WEFT_COLOR = '#e8b4c8';

// A 2/2 twill: straight threading, twill tie-up, straight treadling.
const THREADING = Array.from({ length: ENDS }, (_, e) =>
  Array.from({ length: SHAFTS }, (_, s) => s === e % SHAFTS)
);
const TIE_UP = Array.from({ length: TREADLES }, (_, t) =>
  Array.from({ length: SHAFTS }, (_, s) => s === t || s === (t + 1) % SHAFTS)
);
const TREADLING = Array.from({ length: PICKS }, (_, p) =>
  Array.from({ length: TREADLES }, (_, t) => t === p % TREADLES)
);

// Display order matches DraftLayout: shaft 1 on bottom row, threading mirrored right-to-left.
const THREADING_VIEW = Array.from({ length: SHAFTS }, (_, r) =>
  Array.from({ length: ENDS }, (_, c) => THREADING[ENDS - 1 - c][SHAFTS - 1 - r])
);
const TIE_UP_VIEW = Array.from({ length: SHAFTS }, (_, r) =>
  Array.from({ length: TREADLES }, (_, t) => TIE_UP[t][SHAFTS - 1 - r])
);

// Mirrored drawdown matching DraftLayout (end index mapped right-to-left).
const DRAWDOWN_MIRRORED = Array.from({ length: PICKS }, (_, pick) => {
  const treadle = TREADLING[pick].findIndex(Boolean);
  return Array.from({ length: ENDS }, (_, col) => {
    const end = ENDS - 1 - col;
    const shaft = THREADING[end].findIndex(Boolean);
    return shaft >= 0 && treadle >= 0 && !!TIE_UP[treadle][shaft];
  });
});

const WARP_COLORS = Array(ENDS).fill(WARP_COLOR);
const WEFT_COLORS = Array(PICKS).fill(WEFT_COLOR);

// Yarn figure uses the editor's generators (reversed visually for right-to-left warp).
const OMBRE_WARP = ombreColors(WARP_COLOR, WEFT_COLOR, ENDS);
const MARLED_WEFT = marledColors(WARP_COLOR, WEFT_COLOR, PICKS);

function Region({ label, labelPos = 'top', active = false, faded = false, paper = false, width, children }) {
  const labelColor = paper ? 'text-[#8a7080]' : 'text-muted-foreground';
  return (
    <div className={`flex flex-col items-start ${faded ? 'opacity-25' : ''}`}>
      {label && labelPos === 'top' && (
        <span
          className={`flex justify-center whitespace-nowrap text-[9px] font-body font-semibold uppercase tracking-wider mb-0.5 ${labelColor}`}
          style={width ? { width } : undefined}
        >
          {label}
        </span>
      )}
      <div className={active ? 'rounded-md ring-2 ring-primary ring-offset-2 ring-offset-card' : ''}>
        {children}
      </div>
      {label && labelPos === 'bottom' && (
        <span
          className={`flex justify-center whitespace-nowrap text-[9px] font-body font-semibold uppercase tracking-wider mt-0.5 ${labelColor}`}
          style={width ? { width } : undefined}
        >
          {label}
        </span>
      )}
    </div>
  );
}

function MiniLoomToggle({ label, checked = false, paper = false }) {
  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[8px] font-body font-medium leading-none whitespace-nowrap ${
        checked
          ? 'border-primary bg-primary text-primary-foreground'
          : paper
            ? 'border-[#e8d5e0] bg-white text-[#8a7080]'
            : 'border-border bg-card text-muted-foreground'
      }`}
    >
      <span
        className={`flex h-2.5 w-2.5 items-center justify-center rounded-[2px] border ${
          checked
            ? 'border-primary-foreground bg-primary-foreground/20'
            : paper
              ? 'border-[#8a7080]/50'
              : 'border-muted-foreground/50'
        }`}
      >
        {checked && <Check className="h-2 w-2" />}
      </span>
      {label}
    </div>
  );
}

function MiniHorizontalBracket({ start = 4, end = 11, label = '2x' }) {
  const left = (ENDS - 1 - end) * CELL;
  const width = (end - start + 1) * CELL;
  return (
    <div className="relative" style={{ width: ENDS * CELL, height: 18 }}>
      <div className="absolute flex flex-col items-center" style={{ left, width, top: 0 }}>
        <span className="h-1.5 w-full rounded-t-sm border-l-2 border-r-2 border-t-2 border-primary" />
        <span className="mt-0.5 font-body text-[8px] font-semibold leading-none text-primary">{label}</span>
      </div>
    </div>
  );
}

function MiniVerticalBracket({ start = 4, end = 11, label = '2x' }) {
  const top = start * CELL;
  const height = (end - start + 1) * CELL;
  return (
    <div className="relative" style={{ width: 22, height: PICKS * CELL }}>
      <div className="absolute flex flex-row items-center" style={{ top, height, left: 0 }}>
        <span className="mr-0.5 h-full w-1.5 rounded-l-sm border-b-2 border-r-2 border-t-2 border-primary" />
        <span className="font-body text-[8px] font-semibold leading-none text-primary">{label}</span>
      </div>
    </div>
  );
}

export default function HelpDraftPreview({ highlight = 'overview', paper = false }) {
  const isBars = highlight === 'bars';
  const isCopy = highlight === 'copy';
  const isYarn = highlight === 'yarn';
  const anyHighlight = isBars || isCopy;

  const warpColors = isYarn ? OMBRE_WARP : WARP_COLORS;
  const weftColors = isYarn ? MARLED_WEFT : WEFT_COLORS;
  const mirroredWarpColors = [...warpColors].reverse();
  const mirroredDrawdown = DRAWDOWN_MIRRORED;
  const leftGridW = ENDS * CELL + 2;
  const rightGridW = TREADLES * CELL + 2;
  const labelColor = paper ? 'text-[#8a7080]' : 'text-muted-foreground';
  const borderClass = paper ? 'border-[#2d1f3d]/25' : 'border-border';

  const faded = (active) => anyHighlight && !active;

  return (
    <div
      className={`rounded-2xl border p-3 ${
        paper ? 'border-[#e8d5e0] bg-white' : 'border-border bg-muted/40'
      }`}
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className={`text-[10px] font-body font-semibold uppercase tracking-wider ${labelColor}`}>
          {isYarn ? 'Ombré warp · Marled weft' : 'Example Draft'}
        </span>
        <span className={`text-[10px] font-body font-semibold ${paper ? 'text-[#8a4a68]' : 'text-primary'}`}>
          {isBars && 'Paint Warp & Weft bars'}
          {isYarn && 'Two-color yarn swatches'}
          {isCopy && 'Select · Copy · Repeat'}
          {!isBars && !isYarn && !isCopy && '4 shafts · 4 treadles · Right-to-left threading'}
        </span>
      </div>

      {/* Matches DraftLayout.jsx 1:1 */}
      <div className="inline-flex flex-col gap-1">
        {/* Top row: [Brackets + Warp colors + Threading] | [Loom toggles + Tie-up] */}
        <div className="flex gap-1.5 items-end">
          <div className="flex flex-col items-start gap-0.5">
            <div className={faded(isCopy)}>
              <MiniHorizontalBracket start={4} end={11} label="2x" />
            </div>
            <Region
              label={isYarn ? 'Warp — ombré' : 'Warp colors'}
              active={isBars || isYarn}
              faded={faded(isBars)}
              paper={paper}
              width={leftGridW}
            >
              <MiniColorBar colors={mirroredWarpColors} cell={CELL} borderClass={borderClass} />
            </Region>
            <Region active={isCopy} faded={faded(isCopy)} paper={paper} width={leftGridW}>
              <MiniGrid
                data={THREADING_VIEW}
                onColor="hsl(var(--thread-fill))"
                cell={CELL}
                borderClass={borderClass}
                selection={isCopy ? { r0: 0, c0: 4, r1: SHAFTS - 1, c1: 11 } : null}
              />
              <span
                className={`flex justify-center whitespace-nowrap text-[9px] font-body font-semibold uppercase tracking-wider mt-0.5 ${labelColor}`}
                style={{ width: leftGridW }}
              >
                Threading ←
              </span>
            </Region>
          </div>

          <div className="flex flex-col items-start gap-0.5">
            <div className={`flex flex-col gap-0.5 mb-0.5 ${faded(false)}`}>
              <MiniLoomToggle label="Sinking Shaft Loom" paper={paper} />
              <MiniLoomToggle label="Countermarch Loom" paper={paper} />
            </div>
            <Region faded={faded(false)} paper={paper} width={rightGridW}>
              <MiniGrid data={TIE_UP_VIEW} onColor="hsl(var(--tieup-fill))" cell={CELL} borderClass={borderClass} />
              <span
                className={`flex justify-center whitespace-nowrap text-[9px] font-body font-semibold uppercase tracking-wider mt-0.5 ${labelColor}`}
                style={{ width: rightGridW }}
              >
                Tie-up
              </span>
            </Region>
          </div>
        </div>

        {/* Bottom row: [Drawdown] | [Treadling] | [Weft bar] | [Repeat bracket] */}
        <div className="flex gap-1.5 items-start">
          <Region label="Drawdown" labelPos="bottom" faded={faded(false)} paper={paper} width={leftGridW}>
            <MiniDrawdown
              data={mirroredDrawdown}
              warpColors={mirroredWarpColors}
              weftColors={weftColors}
              cell={CELL}
              borderClass={borderClass}
            />
          </Region>

          <Region label="Treadling" labelPos="bottom" active={isCopy} faded={faded(isCopy)} paper={paper} width={rightGridW}>
            <MiniGrid
              data={TREADLING}
              onColor="hsl(var(--treadling-fill))"
              cell={CELL}
              borderClass={borderClass}
              selection={isCopy ? { r0: 4, c0: 0, r1: 11, c1: TREADLES - 1 } : null}
            />
          </Region>

          <Region
            label={isYarn ? 'Marled' : 'Weft'}
            labelPos="bottom"
            active={isBars || isYarn}
            faded={faded(isBars)}
            paper={paper}
            width={CELL + 2}
          >
            <MiniColorBar colors={weftColors} direction="vertical" cell={CELL} borderClass={borderClass} />
          </Region>

          <div className={faded(isCopy)}>
            <MiniVerticalBracket start={4} end={11} label="2x" />
          </div>
        </div>
      </div>
    </div>
  );
}
