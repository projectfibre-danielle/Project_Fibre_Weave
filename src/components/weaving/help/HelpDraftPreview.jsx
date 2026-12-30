import React from 'react';
import { Check, Download, FileCode2, FlipHorizontal2, Grid2X2, History, House, Palette, PanelLeft, PanelRight, PanelTop, Pin, RotateCw, Save, Settings } from 'lucide-react';
import MiniGrid from './MiniGrid';
import MiniColorBar from './MiniColorBar';
import MiniDrawdown from './MiniDrawdown';
import { marledColors, ombreColors } from '@/lib/yarnEffects';
import { computeDrawdownData } from '@/lib/drawdown';
import { normalizeCellDisplayMode } from '@/lib/projectMath';

const SHAFTS = 4;
const TREADLES = 4;
const ENDS = 16;
const PICKS = 16;
const CELL = 10;

const WARP_COLOR = '#2d1f3d';
const WEFT_COLOR = '#e8b4c8';
const DW_TOP_WARP = '#2d1f3d';
const DW_BOT_WARP = '#8a7080';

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

// Double-width example: shafts 1-2 = Top layer plain weave (T treadles 1 & 2),
// shafts 3-4 = Bottom layer plain weave (B treadles 3 & 4 also lift top shafts 1 & 2).
const DW_TIE_UP = [
  [true, false, false, false],
  [false, true, false, false],
  [true, true, true, false],
  [true, true, false, true],
];
const DW_TREADLE_LAYERS = ['T', 'T', 'B', 'B'];
// T, B, B, T sequence: Pick 1 (T), Pick 2 (B), Pick 3 (B), Pick 4 (T)
const DW_TREADLING_ORDER = [0, 2, 3, 1];
const DW_TREADLING = Array.from({ length: PICKS }, (_, p) =>
  Array.from({ length: TREADLES }, (_, t) => t === DW_TREADLING_ORDER[p % DW_TREADLING_ORDER.length])
);
const DW_WARP_COLORS = Array.from({ length: ENDS }, (_, e) => (e % 4 < 2 ? DW_TOP_WARP : DW_BOT_WARP));
const DW_WEFT_COLORS = Array.from({ length: PICKS }, (_, p) => (DW_TREADLE_LAYERS[DW_TREADLING_ORDER[p % 4]] === 'T' ? '#e8b4c8' : '#d6cad8'));

// Display order matches DraftLayout: shaft 1 on bottom row, threading mirrored right-to-left.
const THREADING_VIEW = Array.from({ length: SHAFTS }, (_, r) =>
  Array.from({ length: ENDS }, (_, c) => THREADING[ENDS - 1 - c][SHAFTS - 1 - r])
);
const TIE_UP_VIEW = Array.from({ length: SHAFTS }, (_, r) =>
  Array.from({ length: TREADLES }, (_, t) => TIE_UP[t][SHAFTS - 1 - r])
);
const DW_TIE_UP_VIEW = Array.from({ length: SHAFTS }, (_, r) =>
  Array.from({ length: TREADLES }, (_, t) => DW_TIE_UP[t][SHAFTS - 1 - r])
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

const DW_DRAWDOWN = computeDrawdownData({
  threading: THREADING,
  tieUp: DW_TIE_UP,
  treadling: DW_TREADLING,
  warpEnds: ENDS,
  weftPicks: PICKS,
  shafts: SHAFTS,
  treadles: TREADLES,
  doubleWidth: true,
  treadleLayers: DW_TREADLE_LAYERS,
  foldSide: 'left',
  mirror: true,
});

const WARP_COLORS = Array(ENDS).fill(WARP_COLOR);
const WEFT_COLORS = Array(PICKS).fill(WEFT_COLOR);

// Yarn figure uses the editor's yarn helpers (reversed visually for right-to-left warp).
const OMBRE_WARP = ombreColors(WARP_COLOR, WEFT_COLOR, ENDS);
const MARLED_WEFT = marledColors(WARP_COLOR, WEFT_COLOR, PICKS);

function Region({ label, labelPos = 'top', active = false, faded = false, paper = false, width, className = '', children }) {
  const labelColor = paper ? 'text-[#8a7080]' : 'text-muted-foreground';
  return (
    <div className={`flex flex-col items-start ${faded ? 'opacity-25' : ''} ${className}`}>
      {label && labelPos === 'top' && (
        <span
          className={`flex justify-center whitespace-nowrap text-[8px] font-body font-semibold uppercase tracking-wider mb-0.5 ${labelColor}`}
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
          className={`flex justify-center whitespace-nowrap text-[8px] font-body font-semibold uppercase tracking-wider mt-0.5 ${labelColor}`}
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

export default function HelpDraftPreview({ highlight = 'overview', paper = false, cellDisplayMode = 'box' }) {
  const isBars = highlight === 'bars';
  const isCopy = highlight === 'copy';
  const isYarn = highlight === 'yarn';
  const isDoubleWidth = highlight === 'doubleWidth';
  const displayMode = normalizeCellDisplayMode(cellDisplayMode);
  const showToolbarStrip = highlight === 'overview' || isDoubleWidth;
  const anyHighlight = isBars || isCopy;

  const warpColors = isYarn ? OMBRE_WARP : isDoubleWidth ? DW_WARP_COLORS : WARP_COLORS;
  const weftColors = isYarn ? MARLED_WEFT : isDoubleWidth ? DW_WEFT_COLORS : WEFT_COLORS;
  const mirroredWarpColors = [...warpColors].reverse();
  const topWarpColors = DW_DRAWDOWN.top.endIndices.map((end) => warpColors[end] || DW_TOP_WARP);
  const topWeftColors = DW_DRAWDOWN.top.pickIndices.map((pick) => weftColors[pick] || WEFT_COLOR);
  const bottomWarpColors = DW_DRAWDOWN.bottom.endIndices.map((end) => warpColors[end] || DW_BOT_WARP);
  const bottomWeftColors = DW_DRAWDOWN.bottom.pickIndices.map((pick) => weftColors[pick] || WEFT_COLOR);
  const tieUpView = isDoubleWidth ? DW_TIE_UP_VIEW : TIE_UP_VIEW;

  const leftGridW = ENDS * CELL + 2;
  const rightGridW = TREADLES * CELL + 2;
  const labelColor = paper ? 'text-[#8a7080]' : 'text-muted-foreground';
  const borderClass = paper ? 'border-[#2d1f3d]/25' : 'border-border';

  const faded = (active) => anyHighlight && !active;
  const fadedClass = (active) => (faded(active) ? 'opacity-25' : '');

  return (
    <div
      className={`rounded-2xl border p-3 ${
        paper ? 'border-[#e8d5e0] bg-white' : 'border-border bg-muted/40'
      }`}
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className={`text-[10px] font-body font-semibold uppercase tracking-wider ${labelColor}`}>
          {isYarn ? 'Ombré warp · Marled weft' : isDoubleWidth ? 'Double Width · Split Drawdown' : 'Example Draft'}
        </span>
        <span className={`text-[10px] font-body font-semibold ${paper ? 'text-[#8a4a68]' : 'text-primary'}`}>
          {isBars && 'Paint Warp & Weft bars'}
          {isYarn && 'Two-color yarn swatches'}
          {isCopy && 'Select · Copy · Paste · Repeat'}
          {isDoubleWidth && 'Fold: Left | T ↗ · B ↙ · T,B,B,T'}
          {!isBars && !isYarn && !isCopy && !isDoubleWidth && '4 shafts · 4 treadles · Right-to-left threading'}
        </span>
      </div>

      {showToolbarStrip && (
        <div
          className={`mb-2.5 space-y-1.5 rounded-xl border px-2 py-1.5 ${
            paper ? 'border-[#e8d5e0] bg-[#fdfafc]' : 'border-border/70 bg-card/80'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-1 border-b border-border/50 pb-1">
            <div className="flex items-center gap-1">
              <span
                title="Home → Draft Library"
                className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[7px] font-body font-medium leading-none ${
                  paper ? 'border-[#e8d5e0] bg-white text-[#8a4a68]' : 'border-primary/30 bg-card text-primary'
                }`}
              >
                <House className="h-2.5 w-2.5" /> Home → Library
              </span>
              <span className={`font-heading text-[9px] font-semibold ${paper ? 'text-[#2d1f3d]' : 'text-foreground'}`}>
                2/2 Twill
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1 text-[7px] font-body">
              <span className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 ${paper ? 'border-[#e8d5e0] bg-white text-[#8a4a68]' : 'border-primary/30 text-primary'}`}>
                <Save className="h-2 w-2" /> Save
              </span>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-primary px-1.5 py-0.5 font-medium text-primary-foreground">
                <Download className="h-2 w-2" /> Export
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <span className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[7px] font-body font-medium ${paper ? 'border-[#e8d5e0] bg-white text-[#8a4a68]' : 'border-primary/30 bg-primary/10 text-primary'}`}>
              <Settings className="h-2 w-2" /> Draft settings
            </span>
            <span className={`inline-flex items-center gap-0.5 rounded-full border px-1 py-0.5 text-[7px] font-body ${paper ? 'border-[#e8d5e0] bg-white text-[#8a7080]' : 'border-border bg-muted/40 text-muted-foreground'}`}>
              <PanelTop className="h-2 w-2 text-primary" />
              <PanelLeft className="h-2 w-2" />
              <PanelRight className="h-2 w-2" />
            </span>
            <span className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[7px] font-body ${paper ? 'border-[#e8d5e0] bg-white text-[#8a4a68]' : 'border-primary/30 text-primary'}`}>
              <Pin className="h-2 w-2" /> Pin
            </span>
            <span className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[7px] font-body ${paper ? 'border-[#e8d5e0] bg-white text-[#2d1f3d]' : 'border-border bg-card text-foreground'}`}>
              <span className="h-2 w-2 rounded-full border border-border" style={{ background: WARP_COLOR }} /> Warp
            </span>
            <span className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[7px] font-body ${paper ? 'border-[#e8d5e0] bg-white text-[#2d1f3d]' : 'border-border bg-card text-foreground'}`}>
              <span className="h-2 w-2 rounded-full border border-border" style={{ background: WEFT_COLOR }} /> Weft
            </span>
            <span className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[7px] font-body ${paper ? 'border-[#e8d5e0] bg-white text-[#8a4a68]' : 'border-primary/30 text-primary'}`}>
              <RotateCw className="h-2 w-2" /> Turn Draft
            </span>
            <span className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[7px] font-body font-medium ${paper ? 'border-[#e8d5e0] bg-white text-[#8a4a68]' : 'border-primary/30 bg-primary/10 text-primary'}`}>
              <FlipHorizontal2 className="h-2 w-2" /> Mirror / Flip
            </span>
            <span className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[7px] font-body ${paper ? 'border-[#e8d5e0] bg-white text-[#8a4a68]' : 'border-primary/30 text-primary'}`}>
              <Palette className="h-2 w-2" /> Palettes
            </span>
            <span className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[7px] font-body font-medium ${paper ? 'border-[#e8d5e0] bg-white text-[#8a4a68]' : 'border-primary/30 bg-primary/10 text-primary'}`}>
              <Grid2X2 className="h-2 w-2" /> Warp &amp; Weft Color Sett
            </span>
            <span className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[7px] font-body ${paper ? 'border-[#e8d5e0] bg-white text-[#8a4a68]' : 'border-primary/30 text-primary'}`}>
              <FileCode2 className="h-2 w-2" /> File
            </span>
            <span className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[7px] font-body ${paper ? 'border-[#e8d5e0] bg-white text-[#8a4a68]' : 'border-primary/30 text-primary'}`}>
              <History className="h-2 w-2" /> History
            </span>
          </div>
        </div>
      )}

      {/* Matches DraftLayout.jsx 1:1 */}
      <div className="inline-flex flex-col gap-1">
        {/* Top row: [Brackets + Warp colors + Threading] | [Loom toggles + T/B + Tie-up] */}
        <div className="flex gap-1.5 items-end">
          <div className="flex flex-col items-start gap-0.5">
            {!isDoubleWidth && (
              <div className={fadedClass(isCopy)}>
                <MiniHorizontalBracket start={4} end={11} label="2x" />
              </div>
            )}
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
              <span
                className={`flex justify-center whitespace-nowrap text-[9px] font-body font-semibold uppercase tracking-wider mb-0.5 ${labelColor}`}
                style={{ width: leftGridW }}
              >
                Threading ←
              </span>
              <MiniGrid
                data={THREADING_VIEW}
                onColor="hsl(var(--thread-fill))"
                cell={CELL}
                borderClass={borderClass}
                cellDisplayMode={displayMode}
                getCellText={(r) => String(SHAFTS - r)}
                paper={paper}
                selection={isCopy ? { r0: 0, c0: 4, r1: SHAFTS - 1, c1: 11 } : null}
              />
            </Region>
          </div>

          <div className="flex flex-col items-start gap-0.5">
            <div className={`flex flex-col items-start gap-0.5 mb-0.5 ${fadedClass(false)}`}>
              <MiniLoomToggle label="Sinking Shaft Loom" paper={paper} />
              <MiniLoomToggle label="Countermarch Loom" paper={paper} />
              <MiniLoomToggle label="Tabletop / multiple treadles" paper={paper} />
              <MiniLoomToggle label="Double width" checked={isDoubleWidth} paper={paper} />
            </div>
            <span
              className={`flex justify-center whitespace-nowrap text-[9px] font-body font-semibold uppercase tracking-wider ${labelColor}`}
              style={{ width: rightGridW }}
            >
              Tie-up
            </span>
            {isDoubleWidth && (
              <div
                className={`overflow-hidden rounded border ${borderClass} ${fadedClass(false)}`}
                style={{ display: 'grid', gridTemplateColumns: `repeat(${TREADLES}, ${CELL}px)` }}
              >
                {DW_TREADLE_LAYERS.map((layer, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-center font-mono text-[8px] font-bold leading-none ${
                      layer === 'T' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                    }`}
                    style={{ width: CELL, height: CELL }}
                  >
                    {layer}
                  </div>
                ))}
              </div>
            )}
            <div
              className={`overflow-hidden rounded border ${borderClass} ${fadedClass(false)} ${
                paper ? 'bg-[#fdfafc] text-[#2d1f3d]' : 'bg-muted/40 text-foreground'
              }`}
              style={{ display: 'grid', gridTemplateColumns: `repeat(${TREADLES}, ${CELL}px)` }}
            >
              {Array.from({ length: TREADLES }, (_, t) => (
                <div
                  key={t}
                  className="flex items-center justify-center border-[0.5px] border-border/40 font-mono text-[7px] font-semibold leading-none tabular-nums"
                  style={{ width: CELL, height: CELL }}
                >
                  {t + 1}
                </div>
              ))}
            </div>
            <Region faded={faded(false)} paper={paper} width={rightGridW}>
              <MiniGrid
                data={tieUpView}
                onColor="hsl(var(--tieup-fill))"
                cell={CELL}
                borderClass={borderClass}
                cellDisplayMode={displayMode}
                getCellText={(r) => String(SHAFTS - r)}
                paper={paper}
              />
            </Region>
          </div>
        </div>

        {/* Bottom row: [Drawdown (split when Double Width)] | [Treadling] | [Weft bar] | [Repeat bracket] */}
        <div className="flex gap-3 items-start">
          <div className="flex flex-col items-start" style={{ minWidth: leftGridW }}>
            {isDoubleWidth ? (
              <div className="flex flex-col items-end">
                <div
                  className="mb-0.5 flex items-center justify-between gap-1 text-[7px] font-body font-semibold uppercase tracking-wider"
                  style={{ width: leftGridW }}
                >
                  <span className="rounded border border-primary/40 bg-primary/15 px-1 py-0.5 leading-none text-primary">
                    Fold
                  </span>
                  <span className="h-px flex-1 bg-border/60" aria-hidden="true" />
                  <span
                    className={`rounded border px-1 py-0.5 leading-none ${
                      paper ? 'border-[#e8d5e0] bg-white text-[#8a7080]' : 'border-border bg-muted/50 text-muted-foreground'
                    }`}
                  >
                    Selvedge
                  </span>
                </div>
                <div className="flex items-stretch">
                  <div
                    className={`flex flex-col overflow-hidden rounded-tl-md border border-dashed ${borderClass} ${
                      paper ? 'bg-[#fdfafc] text-[#8a7080]' : 'bg-muted/30 text-muted-foreground'
                    }`}
                    style={{
                      width: DW_DRAWDOWN.bottom.endIndices.length * CELL,
                      height: DW_DRAWDOWN.top.pickIndices.length * CELL,
                    }}
                  >
                    {DW_DRAWDOWN.top.shuttlePaths.map((step) => (
                      <div
                        key={`mini-t-${step.pick}`}
                        className="flex items-center justify-center font-mono text-[6px] font-semibold leading-none whitespace-nowrap"
                        style={{ height: CELL }}
                      >
                        P{step.pick + 1} {step.arrow} {step.shortRoute}
                      </div>
                    ))}
                  </div>
                  <MiniDrawdown
                    data={DW_DRAWDOWN.top.rows}
                    warpColors={topWarpColors}
                    weftColors={topWeftColors}
                    cell={CELL}
                    borderClass={borderClass}
                  />
                </div>
                <div className="flex items-stretch">
                  <MiniDrawdown
                    data={DW_DRAWDOWN.bottom.rows}
                    warpColors={bottomWarpColors}
                    weftColors={bottomWeftColors}
                    cell={CELL}
                    borderClass={borderClass}
                  />
                  <div
                    className={`flex flex-col overflow-hidden rounded-br-md border border-dashed ${borderClass} ${
                      paper ? 'bg-[#fdfafc] text-[#8a7080]' : 'bg-muted/30 text-muted-foreground'
                    }`}
                    style={{
                      width: DW_DRAWDOWN.top.endIndices.length * CELL,
                      height: DW_DRAWDOWN.bottom.pickIndices.length * CELL,
                    }}
                  >
                    {DW_DRAWDOWN.bottom.shuttlePaths.map((step) => (
                      <div
                        key={`mini-b-${step.pick}`}
                        className="flex items-center justify-center font-mono text-[6px] font-semibold leading-none whitespace-nowrap"
                        style={{ height: CELL }}
                      >
                        P{step.pick + 1} {step.arrow} {step.shortRoute}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <MiniDrawdown
                data={DRAWDOWN_MIRRORED}
                warpColors={mirroredWarpColors}
                weftColors={weftColors}
                cell={CELL}
                borderClass={borderClass}
              />
            )}
            <span
              className={`flex justify-center whitespace-nowrap text-[8px] font-body font-semibold uppercase tracking-wider mt-0.5 ${labelColor}`}
              style={{ width: leftGridW }}
            >
              {isDoubleWidth ? 'Drawdown (T ↗ · B ↙)' : 'Drawdown'}
            </span>
          </div>

          <Region active={isCopy} faded={faded(isCopy)} paper={paper} width={rightGridW}>
            <MiniGrid
              data={isDoubleWidth ? DW_TREADLING : TREADLING}
              onColor="hsl(var(--treadling-fill))"
              cell={CELL}
              borderClass={borderClass}
              cellDisplayMode={displayMode}
              getCellText={(_, c) => String(c + 1)}
              paper={paper}
              selection={isCopy ? { r0: 4, c0: 0, r1: 11, c1: TREADLES - 1 } : null}
            />
            <span
              className={`flex justify-center whitespace-nowrap text-[8px] font-body font-semibold uppercase tracking-normal mt-0.5 ${labelColor}`}
              style={{ width: rightGridW }}
            >
              Treadling
            </span>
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

          {!isDoubleWidth && (
            <div className={fadedClass(isCopy)}>
              <MiniVerticalBracket start={4} end={11} label="2x" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
