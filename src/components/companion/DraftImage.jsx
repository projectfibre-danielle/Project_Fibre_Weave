import React from 'react';
import StaticGrid from '@/components/companion/StaticGrid';
import RepeatBrackets from '@/components/weaving/RepeatBrackets';
import DrawdownGrid from '@/components/weaving/DrawdownGrid';
import { normalizeTreadleLayers } from '@/lib/drawdown';
import { normalizeCellDisplayMode } from '@/lib/projectMath';

const CELL = 18;

function ColorStrip({ colors = [], direction = 'horizontal' }) {
  const horizontal = direction === 'horizontal';
  return (
    <div
      className="overflow-hidden rounded-md border border-border"
      style={{
        display: 'grid',
        gridTemplateColumns: horizontal ? `repeat(${colors.length}, ${CELL}px)` : `${CELL}px`,
        gridTemplateRows: horizontal ? `${CELL}px` : `repeat(${colors.length}, ${CELL}px)`,
      }}
    >
      {colors.map((color, index) => {
        const hasDivider = index < colors.length - 1;
        const dividerClass = hasDivider
          ? horizontal
            ? 'border-r-[1.5px] border-r-black/55 shadow-[inset_-1px_0_0_rgba(255,255,255,0.6)]'
            : 'border-b-[1.5px] border-b-black/55 shadow-[inset_0_-1px_0_rgba(255,255,255,0.6)]'
          : '';
        return (
          <div
            key={index}
            className={dividerClass}
            style={{ width: CELL, height: CELL, background: color }}
          />
        );
      })}
    </div>
  );
}

function Caption({ children }) {
  return (
    <span className="mb-1 text-[10px] font-body font-semibold uppercase tracking-wider text-primary">
      {children}
    </span>
  );
}

// The draft as a picture: threading and tie-up for warping, drawdown and treadling for weaving.
export default function DraftImage({ draft, mode = 'warp', threadingBrackets }) {
  if (!draft) return null;
  const shafts = draft.shafts || 4;
  const treadles = draft.treadles || 6;
  const warpEnds = draft.warp_ends || 0;
  const weftPicks = draft.weft_picks || 0;
  const warpBrackets = threadingBrackets || draft.threading_brackets || [];
  const doubleWidth = Boolean(draft.double_width);
  const foldSide = draft.fold_side === 'right' ? 'right' : 'left';
  const treadleLayers = normalizeTreadleLayers(draft.treadle_layers, treadles);
  const cellDisplayMode = normalizeCellDisplayMode(draft.cell_display_mode);

  if (mode === 'warp') {
    const threading = Array.from({ length: shafts }, () => Array(warpEnds).fill(false));
    for (let end = 0; end < warpEnds; end++) {
      for (let shaft = 0; shaft < shafts; shaft++) {
        // Threading is read right to left, so warp end 1 is the rightmost column.
        threading[shafts - 1 - shaft][warpEnds - 1 - end] = draft.threading?.[end]?.[shaft] || false;
      }
    }
    const tieUp = Array.from({ length: shafts }, () => Array(treadles).fill(false));
    const tieUpStates = Array.from({ length: shafts }, () => Array(treadles).fill(0));
    for (let treadle = 0; treadle < treadles; treadle++) {
      for (let shaft = 0; shaft < shafts; shaft++) {
        tieUp[shafts - 1 - shaft][treadle] = draft.tie_up?.[treadle]?.[shaft] || false;
        tieUpStates[shafts - 1 - shaft][treadle] = draft.countermarch_tie_up?.[treadle]?.[shaft] || 0;
      }
    }

    return (
      <div className="flex items-start gap-3 overflow-x-auto pb-1">
        <div className="flex flex-col items-center">
          <Caption>Threading</Caption>
          <RepeatBrackets
            brackets={warpBrackets}
            count={warpEnds}
            direction="horizontal"
            mirror
            flip
          />
          <ColorStrip colors={[...(draft.warp_colors || [])].reverse()} />
          <StaticGrid
            rows={shafts}
            cols={warpEnds}
            data={threading}
            cellDisplayMode={cellDisplayMode}
            getCellText={(r) => String(shafts - r)}
          />
        </div>
        <div className="flex flex-col items-center">
          <Caption>Tie-up</Caption>
          {doubleWidth && (
            <div
              className="mb-1 overflow-hidden rounded-md border border-border"
              style={{ display: 'grid', gridTemplateColumns: `repeat(${treadles}, ${CELL}px)` }}
            >
              {treadleLayers.map((layer, t) => (
                <div
                  key={t}
                  className={`flex items-center justify-center border-[0.5px] border-border/40 font-mono text-[10px] font-bold leading-none ${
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
            className="mb-1 overflow-hidden rounded-md border border-border bg-muted/40"
            style={{ display: 'grid', gridTemplateColumns: `repeat(${treadles}, ${CELL}px)` }}
          >
            {Array.from({ length: treadles }, (_, t) => (
              <div
                key={t}
                className="flex items-center justify-center border-[0.5px] border-border/40 font-mono text-[10px] font-semibold text-foreground leading-none tabular-nums"
                style={{ width: CELL, height: CELL }}
                title={`Treadle ${t + 1}`}
              >
                {t + 1}
              </div>
            ))}
          </div>
          <StaticGrid
            rows={shafts}
            cols={treadles}
            data={draft.countermarch ? tieUpStates : tieUp}
            triState={!!draft.countermarch}
            cellDisplayMode={cellDisplayMode}
            getCellText={(r) => String(shafts - r)}
            getColor={() => 'hsl(var(--tieup-fill))'}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 overflow-x-auto pb-1">
      <div className="flex flex-col items-center">
        <DrawdownGrid
          threading={draft.threading || []}
          tieUp={draft.tie_up || []}
          tieUpStates={draft.countermarch_tie_up || []}
          treadling={draft.treadling || []}
          warpColors={draft.warp_colors || []}
          weftColors={draft.weft_colors || []}
          warpEnds={warpEnds}
          weftPicks={weftPicks}
          shafts={shafts}
          treadles={treadles}
          sinkingShaft={!!draft.sinking_shaft}
          countermarch={!!draft.countermarch}
          doubleWidth={doubleWidth}
          foldSide={foldSide}
          treadleLayers={treadleLayers}
          mirror
        />
      </div>
      <div className="flex flex-col items-center">
        <Caption>Treadling</Caption>
        <StaticGrid
          rows={weftPicks}
          cols={treadles}
          data={draft.treadling || []}
          cellDisplayMode={cellDisplayMode}
          getCellText={(_, c) => String(c + 1)}
          getColor={() => 'hsl(var(--treadling-fill))'}
        />
      </div>
      <div className="flex flex-col items-center">
        <Caption>Weft</Caption>
        <ColorStrip colors={draft.weft_colors || []} direction="vertical" />
      </div>
      {/* The treadling repeats sit to the right of the weft colors */}
      <div className="mt-5">
        <RepeatBrackets
          brackets={draft.treadling_brackets || []}
          count={weftPicks}
          direction="vertical"
        />
      </div>
    </div>
  );
}
