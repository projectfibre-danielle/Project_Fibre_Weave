import React from 'react';
import DraftGrid from '@/components/weaving/DraftGrid';
import ColorBar from '@/components/weaving/ColorBar';
import DrawdownGrid from '@/components/weaving/DrawdownGrid';
import SinkingShaftToggle from '@/components/weaving/SinkingShaftToggle';
import CountermarchToggle from '@/components/weaving/CountermarchToggle';
import RepeatBrackets from '@/components/weaving/RepeatBrackets';
import TreadlingRepeatBrackets from '@/components/weaving/TreadlingRepeatBrackets';
import { normalizeTreadleLayers } from '@/lib/drawdown';

export default function DraftLayout({
  draft, threadingDisplay, tieUpDisplay, countermarchDisplay = [], cp, eraserMode, zoom, barMode,
  sinkingShaft = false, onToggleSinkingShaft,
  countermarch = false, onToggleCountermarch,
  doubleWidth = false, treadleLayers = [], onToggleTreadleLayer,
  onThreadingToggle, onTieUpToggle, onTreadlingToggle, onThreadingPaste,
  onTieUpPaste, onTreadlingPaste, onWarpColorChange, onWeftColorChange, onPaintRange,
  threadingBrackets = [], treadlingBrackets = [], treadlingRepeatParts = null, onRemoveBracket,
  forExport = false,
}) {
  const gridProps = { eraserMode: !forExport && eraserMode, zoom: forExport ? 1 : zoom };
  const patternProps = (source, onPasteClick) => {
    // Pasted pattern only lands back on the grid it was copied from.
    const pastingHere = !forExport && cp.mode === 'pasting' && cp.clipboard?.source === source;
    return {
      ...gridProps,
      selectMode: !forExport && (cp.mode === 'selecting' || cp.mode === 'selected') && (cp.source === source || cp.source === null),
      pasteMode: pastingHere,
      // While a pattern is armed for another grid, this grid stays inert rather than drawing.
      inert: !forExport && cp.mode === 'pasting' && !pastingHere,
      selection: cp.source === source ? cp.selection : null,
      selectionAxis: source === 'treadling' ? 'row' : 'column',
      onSelectStart: (r, c) => { cp.setSource(source); cp.onSelectStart(r, c); },
      onSelectMove: cp.onSelectMove, onSelectEnd: cp.onSelectEnd, onPasteClick,
    };
  };
  const tieUpPattern = patternProps('tieup', onTieUpPaste);
  // A countermarch tie-up is tri-state, so selecting and pasting booleans would lose it.
  const tieUpGridPattern = countermarch
    ? { ...tieUpPattern, selectMode: false, pasteMode: false, inert: !forExport && cp.mode === 'pasting' }
    : tieUpPattern;
  const incomplete = countermarch && countermarchDisplay.some((row) => row.some((v) => !v));

  // Threading reads right to left: warp end 1 is the rightmost column, so the
  // whole threading block is shown mirrored and every tap maps back to its end.
  const warpEnds = draft.warpEnds;
  const mirroredThreading = threadingDisplay.map((row) => [...row].reverse());
  const mirroredWarpColors = [...draft.warpColors].reverse();

  return (
    <div className="inline-flex flex-col gap-1">
      <div className="flex gap-1 items-end">
        {/* The repeat brackets sit above the warp colors, which sit above the threading */}
        <div className="flex flex-col items-start">
          <RepeatBrackets brackets={threadingBrackets} count={warpEnds} direction="horizontal"
            mirror flip forExport={forExport}
            onRemove={forExport || !onRemoveBracket ? undefined : (index, bracket) => onRemoveBracket('threading', index, bracket)} />
          <ColorBar colors={mirroredWarpColors} direction="horizontal" label="Warp colors"
            mode={forExport ? 'paint' : barMode}
            onColorChange={(index, color) => onWarpColorChange(warpEnds - 1 - index, color)}
            onPaintRange={forExport ? undefined : (from, to) => onPaintRange('warp', warpEnds - 1 - to, warpEnds - 1 - from)} />
          <DraftGrid rows={draft.shafts} cols={warpEnds} data={mirroredThreading} label="Threading"
            onToggle={(r, c, value) => onThreadingToggle(warpEnds - 1 - c, draft.shafts - 1 - r, value)}
            getColor={() => 'hsl(var(--thread-fill))'} {...patternProps('threading', onThreadingPaste)} />
        </div>
        <div className="flex flex-col items-start gap-0.5">
          <SinkingShaftToggle
            checked={sinkingShaft}
            onChange={onToggleSinkingShaft}
            readOnly={forExport}
          />
          <CountermarchToggle
            checked={countermarch}
            onChange={onToggleCountermarch}
            readOnly={forExport}
          />
          <div className="flex items-start gap-2">
            <DraftGrid rows={draft.shafts} cols={draft.treadles}
              data={countermarch ? countermarchDisplay : tieUpDisplay} label="Tie-up"
              triState={countermarch}
              onToggle={(r, c, value) => onTieUpToggle(c, draft.shafts - 1 - r, value)}
              getColor={() => 'hsl(var(--tieup-fill))'} {...gridProps}
              {...tieUpGridPattern} />
            {countermarch && !forExport && (
              <div className="max-w-[150px] text-[10px] leading-snug text-muted-foreground">
                <p className="font-heading font-semibold text-foreground">Countermarch caution</p>
                <p className="mt-0.5">Every shaft must be tied to every treadle peddle.</p>
                <p className="mt-0.5">Click once for lifted (O), twice for sunk (X), three times to clear.</p>
                {incomplete && <p className="mt-0.5 font-semibold text-destructive">Some shafts are still blank.</p>}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="flex gap-1 items-start">
        <DrawdownGrid
          {...draft}
          mirror
          sinkingShaft={sinkingShaft}
          countermarch={countermarch}
          tieUpStates={draft.tieUpStates}
          doubleWidth={doubleWidth}
          treadleLayers={treadleLayers}
          alignWithLayerBar={doubleWidth}
        />
        <div className="flex flex-col items-start">
          {doubleWidth && (
            <>
              <span
                className="flex justify-center whitespace-nowrap text-xs font-body font-semibold text-primary mb-1 uppercase tracking-wider"
                style={{ width: draft.treadles * 18 + 2 }}
              >
                Treadling
              </span>
              <div
                role="group"
                aria-label="Treadle layer assignments (Top or Bottom)"
                className="border border-border rounded-md overflow-hidden mb-1 select-none"
                style={{ display: 'grid', gridTemplateColumns: `repeat(${draft.treadles}, 18px)` }}
              >
                {normalizeTreadleLayers(treadleLayers, draft.treadles).map((layer, treadleIdx) => {
                  const isTop = layer !== 'B';
                  return (
                    <button
                      key={treadleIdx}
                      type="button"
                      disabled={forExport || !onToggleTreadleLayer}
                      onClick={() => onToggleTreadleLayer?.(treadleIdx)}
                      aria-label={`Treadle ${treadleIdx + 1} layer: ${isTop ? 'Top (T)' : 'Bottom (B)'}`}
                      title={`Treadle ${treadleIdx + 1}: ${isTop ? 'Top layer (T)' : 'Bottom layer (B)'} — click to switch`}
                      className={`flex items-center justify-center w-[18px] h-[18px] border-[0.5px] border-border/40 text-[10px] font-mono font-bold leading-none transition-colors ${
                        isTop
                          ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                          : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      } ${forExport ? 'cursor-default' : 'cursor-pointer'}`}
                    >
                      {layer}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          <DraftGrid
            rows={draft.weftPicks}
            cols={draft.treadles}
            data={draft.treadling}
            label={doubleWidth ? undefined : 'Treadling'}
            onToggle={onTreadlingToggle}
            getColor={() => 'hsl(var(--treadling-fill))'}
            {...patternProps('treadling', onTreadlingPaste)}
          />
        </div>
        {/* The weft colors share the treadling's top line, so pick one matches row one */}
        <div className={doubleWidth ? 'mt-6' : ''}>
          <ColorBar colors={draft.weftColors} direction="vertical" label="Weft"
            mode={forExport ? 'paint' : barMode} onColorChange={onWeftColorChange}
            onPaintRange={forExport ? undefined : (from, to) => onPaintRange('weft', from, to)} />
        </div>
        {/* The treadling repeats sit to the right of the weft colors */}
        <div className={doubleWidth ? 'mt-[44px]' : 'mt-5'}>
          <RepeatBrackets brackets={treadlingBrackets} count={draft.weftPicks} direction="vertical"
            forExport={forExport}
            onRemove={forExport || !onRemoveBracket ? undefined : (index, bracket) => onRemoveBracket('treadling', index, bracket)} />
        </div>
        <div className={doubleWidth ? 'mt-[44px]' : 'mt-5'}>
          <TreadlingRepeatBrackets parts={treadlingRepeatParts} weftPicks={draft.weftPicks} forExport={forExport} />
        </div>
      </div>
    </div>
  );
}
