import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import DraftGrid from '@/components/weaving/DraftGrid';
import ColorBar from '@/components/weaving/ColorBar';
import DrawdownGrid from '@/components/weaving/DrawdownGrid';
import SinkingShaftToggle from '@/components/weaving/SinkingShaftToggle';
import CountermarchToggle from '@/components/weaving/CountermarchToggle';
import MultiTreadleToggle from '@/components/weaving/MultiTreadleToggle';
import DoubleWidthToggle from '@/components/weaving/DoubleWidthToggle';
import RepeatBrackets from '@/components/weaving/RepeatBrackets';
import TreadlingRepeatBrackets from '@/components/weaving/TreadlingRepeatBrackets';
import { normalizeTreadleLayers } from '@/lib/drawdown';
import { normalizeCellDisplayMode } from '@/lib/projectMath';

const CELL = 18;
const GET_THREAD_COLOR = () => 'hsl(var(--thread-fill))';
const GET_TIEUP_COLOR = () => 'hsl(var(--tieup-fill))';
const GET_TREADLING_COLOR = () => 'hsl(var(--treadling-fill))';

const DraftLayout = memo(function DraftLayout({
  draft, threadingDisplay, tieUpDisplay, countermarchDisplay = [], cp, eraserMode, zoom,
  cellDisplayMode = 'box',
  sinkingShaft = false, onToggleSinkingShaft,
  countermarch = false, onToggleCountermarch,
  multipleTreadles = false, onToggleMultipleTreadles,
  doubleWidth = false, onToggleDoubleWidth, foldSide = 'left', treadleLayers = [], onToggleTreadleLayer,
  onReorderTreadles,
  onThreadingToggle, onTieUpToggle, onTreadlingToggle, onStrokeStart, onStrokeEnd, onThreadingPaste,
  onTieUpPaste, onTreadlingPaste, onWarpColorsPaste, onWeftColorsPaste, onPaintRange,
  threadingBrackets = [], treadlingBrackets = [], treadlingRepeatParts = null, onRemoveBracket,
  forExport = false,
}) {
  const normalizedCellDisplay = normalizeCellDisplayMode(cellDisplayMode);
  const treadleHeaderRef = useRef(null);
  const treadleBtnRefs = useRef([]);
  const treadleDragRef = useRef(null);
  const [treadleDrag, setTreadleDrag] = useState(null);

  const gridProps = {
    eraserMode: !forExport && eraserMode,
    zoom: forExport ? 1 : zoom,
    cellDisplayMode: normalizedCellDisplay,
    onStrokeStart: forExport ? undefined : onStrokeStart,
    onStrokeEnd: forExport ? undefined : onStrokeEnd,
  };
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
  const colorPatternProps = (source, onPasteClick) => {
    const clipboardIsColors =
      cp.clipboard?.source === 'warpColors' || cp.clipboard?.source === 'weftColors';
    const pastingHere = !forExport && cp.mode === 'pasting' && clipboardIsColors;
    const isHorizontal = source === 'warpColors';
    return {
      selectMode:
        !forExport &&
        (cp.mode === 'selecting' || cp.mode === 'selected') &&
        (cp.source === source || cp.source === null),
      pasteMode: pastingHere,
      inert: !forExport && cp.mode === 'pasting' && !pastingHere,
      selection: cp.source === source ? cp.selection : null,
      onSelectStart: (idx) => {
        cp.setSource(source);
        cp.onSelectStart(isHorizontal ? 0 : idx, isHorizontal ? idx : 0);
      },
      onSelectMove: (idx) => cp.onSelectMove(isHorizontal ? 0 : idx, isHorizontal ? idx : 0),
      onSelectEnd: cp.onSelectEnd,
      onPasteClick,
    };
  };
  const tieUpPattern = patternProps('tieup', onTieUpPaste);
  // A countermarch tie-up is tri-state, so selecting and pasting booleans would lose it.
  const tieUpGridPattern = countermarch
    ? { ...tieUpPattern, selectMode: false, pasteMode: false, inert: !forExport && cp.mode === 'pasting' }
    : tieUpPattern;
  const incomplete = countermarch && countermarchDisplay.some((row) => row.some((v) => !v));

  const getShaftCellText = useCallback((r) => String(draft.shafts - r), [draft.shafts]);
  const getTreadleCellText = useCallback((_, c) => String(c + 1), []);

  // Threading reads right to left: warp end 1 is the rightmost column, so the
  // whole threading block is shown mirrored and every tap maps back to its end.
  const warpEnds = draft.warpEnds;
  const mirroredThreading = useMemo(
    () => threadingDisplay.map((row) => [...row].reverse()),
    [threadingDisplay]
  );
  const mirroredWarpColors = useMemo(
    () => [...draft.warpColors].reverse(),
    [draft.warpColors]
  );
  const resolvedTreadleLayers = useMemo(
    () => normalizeTreadleLayers(treadleLayers, draft.treadles),
    [treadleLayers, draft.treadles]
  );

  const canReorderTreadles = !forExport && typeof onReorderTreadles === 'function' && draft.treadles > 1;
  const tieUpTotalW = draft.treadles * CELL;

  const treadleIndexAtClientX = useCallback(
    (clientX) => {
      const el = treadleHeaderRef.current;
      if (!el || draft.treadles <= 0) return null;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return null;
      const raw = Math.floor(((clientX - rect.left) / rect.width) * draft.treadles);
      return Math.max(0, Math.min(draft.treadles - 1, raw));
    },
    [draft.treadles]
  );

  const handleTreadlePointerDown = (e) => {
    if (!canReorderTreadles) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const col = treadleIndexAtClientX(e.clientX);
    if (col === null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const next = { fromIndex: col, overIndex: col, startX: e.clientX, active: false };
    treadleDragRef.current = next;
    setTreadleDrag({ fromIndex: col, overIndex: col, active: false });
  };

  const handleTreadlePointerMove = (e) => {
    const cur = treadleDragRef.current;
    if (!cur) return;
    const col = treadleIndexAtClientX(e.clientX);
    if (col === null) return;
    const movedEnough = cur.active || Math.abs(e.clientX - cur.startX) >= 4 || col !== cur.fromIndex;
    if (cur.overIndex === col && cur.active === movedEnough) return;
    cur.overIndex = col;
    cur.active = movedEnough;
    setTreadleDrag({ fromIndex: cur.fromIndex, overIndex: col, active: movedEnough });
  };

  const handleTreadlePointerUp = (e) => {
    const cur = treadleDragRef.current;
    treadleDragRef.current = null;
    setTreadleDrag(null);
    if (!cur) return;
    if (e.type === 'pointerup') {
      const col = treadleIndexAtClientX(e.clientX);
      const target = col !== null ? col : cur.overIndex;
      if ((cur.active || target !== cur.fromIndex) && target !== cur.fromIndex) {
        onReorderTreadles?.(cur.fromIndex, target);
      }
    }
  };

  const handleTreadleKeyDown = (treadleIdx, e) => {
    if (!canReorderTreadles) return;
    if (e.key === 'ArrowLeft' && treadleIdx > 0) {
      e.preventDefault();
      onReorderTreadles(treadleIdx, treadleIdx - 1);
      window.requestAnimationFrame(() => treadleBtnRefs.current[treadleIdx - 1]?.focus());
    } else if (e.key === 'ArrowRight' && treadleIdx < draft.treadles - 1) {
      e.preventDefault();
      onReorderTreadles(treadleIdx, treadleIdx + 1);
      window.requestAnimationFrame(() => treadleBtnRefs.current[treadleIdx + 1]?.focus());
    }
  };

  const isDraggingTreadle = Boolean(treadleDrag?.active);

  return (
    <div className="inline-flex flex-col gap-1">
      <div className="flex gap-1 items-end">
        {/* The repeat brackets sit above the warp colors, which sit above the threading */}
        <div className="flex flex-col items-start">
          <RepeatBrackets brackets={threadingBrackets} count={warpEnds} direction="horizontal"
            mirror flip forExport={forExport}
            onRemove={forExport || !onRemoveBracket ? undefined : (index, bracket) => onRemoveBracket('threading', index, bracket)} />
          <ColorBar
            colors={mirroredWarpColors}
            direction="horizontal"
            label="Warp colors"
            zoom={forExport ? 1 : zoom}
            onPaintRange={forExport ? undefined : (from, to) => onPaintRange('warp', warpEnds - 1 - to, warpEnds - 1 - from)}
            {...colorPatternProps('warpColors', onWarpColorsPaste)}
          />
          <DraftGrid rows={draft.shafts} cols={warpEnds} data={mirroredThreading} label="Threading"
            onToggle={(r, c, value, opts) => onThreadingToggle(warpEnds - 1 - c, draft.shafts - 1 - r, value, opts)}
            getColor={GET_THREAD_COLOR} getCellText={getShaftCellText} {...patternProps('threading', onThreadingPaste)} />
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
          <MultiTreadleToggle
            checked={multipleTreadles}
            onChange={onToggleMultipleTreadles}
            disabled={countermarch}
            readOnly={forExport}
            compact
          />
          <DoubleWidthToggle
            checked={doubleWidth}
            onChange={onToggleDoubleWidth}
            readOnly={forExport}
            compact
          />
          <span
            className="flex justify-center whitespace-nowrap text-xs font-body font-semibold text-primary mt-0.5 uppercase tracking-wider"
            style={{ width: tieUpTotalW + 2 }}
          >
            Tie-up
          </span>
          {doubleWidth && (
            <div
              role="group"
              aria-label="Treadle layer assignments (Top or Bottom)"
              className="border border-border rounded-md overflow-hidden select-none"
              style={{ display: 'grid', gridTemplateColumns: `repeat(${draft.treadles}, ${CELL}px)` }}
            >
              {resolvedTreadleLayers.map((layer, treadleIdx) => {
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
          )}
          <div
            ref={treadleHeaderRef}
            role="group"
            aria-label="Treadle numbers (drag to reorder treadles)"
            className="border border-border rounded-md overflow-hidden select-none bg-muted/40"
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${draft.treadles}, ${CELL}px)`,
              touchAction: canReorderTreadles ? 'none' : 'auto',
              cursor: canReorderTreadles ? (isDraggingTreadle ? 'grabbing' : 'grab') : 'default',
            }}
            onPointerDown={handleTreadlePointerDown}
            onPointerMove={handleTreadlePointerMove}
            onPointerUp={handleTreadlePointerUp}
            onPointerCancel={handleTreadlePointerUp}
            onLostPointerCapture={handleTreadlePointerUp}
          >
            {Array.from({ length: draft.treadles }, (_, treadleIdx) => {
              const isFrom = isDraggingTreadle && treadleDrag.fromIndex === treadleIdx;
              const isTarget =
                isDraggingTreadle &&
                treadleDrag.overIndex === treadleIdx &&
                treadleDrag.overIndex !== treadleDrag.fromIndex;
              return (
                <button
                  key={treadleIdx}
                  ref={(el) => { treadleBtnRefs.current[treadleIdx] = el; }}
                  type="button"
                  draggable={false}
                  disabled={!canReorderTreadles}
                  onKeyDown={(e) => handleTreadleKeyDown(treadleIdx, e)}
                  aria-label={
                    canReorderTreadles
                      ? `Treadle ${treadleIdx + 1} — drag or press arrow keys to reorder`
                      : `Treadle ${treadleIdx + 1}`
                  }
                  title={
                    canReorderTreadles
                      ? `Treadle ${treadleIdx + 1} — drag left or right to reorder`
                      : `Treadle ${treadleIdx + 1}`
                  }
                  className={`flex items-center justify-center w-[18px] h-[18px] border-[0.5px] border-border/40 font-mono font-semibold leading-none tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary ${
                    treadleIdx + 1 >= 10 ? 'text-[9px]' : 'text-[10px]'
                  } ${
                    isFrom
                      ? 'bg-primary text-primary-foreground'
                      : isTarget
                        ? 'bg-primary/25 text-primary ring-1 ring-inset ring-primary'
                        : 'text-foreground hover:bg-primary/10'
                  } ${canReorderTreadles ? (isDraggingTreadle ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'}`}
                >
                  {treadleIdx + 1}
                </button>
              );
            })}
          </div>
          <div className="flex items-start gap-2">
            <div className="relative">
              <DraftGrid rows={draft.shafts} cols={draft.treadles}
                data={countermarch ? countermarchDisplay : tieUpDisplay}
                label={null}
                ariaLabel="Tie-up"
                triState={countermarch}
                onToggle={(r, c, value, opts) => onTieUpToggle(c, draft.shafts - 1 - r, value, opts)}
                getColor={GET_TIEUP_COLOR} getCellText={getShaftCellText} {...gridProps}
                {...tieUpGridPattern} />
              {isDraggingTreadle && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[1px] rounded-[5px] overflow-hidden"
                >
                  <div
                    className="absolute top-0 bottom-0 bg-primary/15 border-x border-primary/50"
                    style={{ left: treadleDrag.fromIndex * CELL, width: CELL }}
                  />
                  {treadleDrag.overIndex !== treadleDrag.fromIndex && (
                    <div
                      className="absolute top-0 bottom-0 bg-primary/25 border-x-2 border-primary"
                      style={{ left: treadleDrag.overIndex * CELL, width: CELL }}
                    />
                  )}
                </div>
              )}
            </div>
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
          zoom={forExport ? 1 : zoom}
          sinkingShaft={sinkingShaft}
          countermarch={countermarch}
          tieUpStates={draft.tieUpStates}
          doubleWidth={doubleWidth}
          foldSide={foldSide}
          treadleLayers={treadleLayers}
        />
        <DraftGrid
          rows={draft.weftPicks}
          cols={draft.treadles}
          data={draft.treadling}
          label="Treadling"
          onToggle={onTreadlingToggle}
          getColor={GET_TREADLING_COLOR}
          getCellText={getTreadleCellText}
          {...patternProps('treadling', onTreadlingPaste)}
        />
        {/* The weft colors share the treadling's top line, so pick one matches row one */}
        <div>
          <ColorBar
            colors={draft.weftColors}
            direction="vertical"
            label="Weft"
            zoom={forExport ? 1 : zoom}
            onPaintRange={forExport ? undefined : (from, to) => onPaintRange('weft', from, to)}
            {...colorPatternProps('weftColors', onWeftColorsPaste)}
          />
        </div>
        {/* The treadling repeats sit to the right of the weft colors */}
        <div className="mt-5">
          <RepeatBrackets brackets={treadlingBrackets} count={draft.weftPicks} direction="vertical"
            forExport={forExport}
            onRemove={forExport || !onRemoveBracket ? undefined : (index, bracket) => onRemoveBracket('treadling', index, bracket)} />
        </div>
        <div className="mt-5">
          <TreadlingRepeatBrackets parts={treadlingRepeatParts} weftPicks={draft.weftPicks} forExport={forExport} />
        </div>
      </div>
    </div>
  );
});

export default DraftLayout;
