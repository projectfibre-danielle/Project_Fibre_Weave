import React from 'react';
import { yarnNameFor } from '@/lib/companionPlans';
import { normalizeTreadleLayers } from '@/lib/drawdown';
import { normalizeCellDisplayMode } from '@/lib/projectMath';
import RepeatBrackets from '@/components/weaving/RepeatBrackets';
import CompanionSection from '@/components/companion/CompanionSection';

const CELL = 18;

export default function TreadlingWeftColumn({
  draft,
  picks = [],
  currentBasePick = 0,
  isCompleted = false,
  activeEntry = null,
  onJumpPick,
  pinned = true,
  onPinnedChange,
}) {
  if (!draft) return null;

  const treadles = draft.treadles || 6;
  const weftPicks = draft.weft_picks || picks.length || 0;
  const weftColors = draft.weft_colors || [];
  const treadling = draft.treadling || [];
  const brackets = draft.treadling_brackets || [];
  const yarnDetails = draft.yarn_details || [];
  const doubleWidth = Boolean(draft.double_width);
  const treadleLayers = normalizeTreadleLayers(draft.treadle_layers, treadles);
  const cellDisplayMode = normalizeCellDisplayMode(draft.cell_display_mode);

  const shedModeLabel = draft.countermarch
    ? 'Countermarch'
    : draft.sinking_shaft
      ? 'Sinking shaft'
      : 'Rising shaft';

  const headerBadge =
    !isCompleted && activeEntry ? (
      <span className="rounded-full bg-primary/10 px-2 py-0.5 font-body text-[10px] font-semibold text-primary tabular-nums">
        {activeEntry.setLabel} · {activeEntry.pickInSet}/{activeEntry.setLength}
      </span>
    ) : null;

  return (
    <CompanionSection
      ariaLabel="Treadling and weft colors"
      title="Treadling & Weft"
      titleClassName="font-heading text-base font-bold text-foreground leading-tight"
      subtitle={
        <span className="font-body text-[11px] text-muted-foreground tabular-nums">
          {weftPicks} {weftPicks === 1 ? 'pick' : 'picks'} · {treadles} {treadles === 1 ? 'treadle' : 'treadles'} · {shedModeLabel}
        </span>
      }
      keepSubtitleWhenPinned
      pinnable
      pinned={pinned}
      onPinnedChange={onPinnedChange}
      pinId="wc-pin-treadling-col"
      pinAriaLabel="Pin Treadling and Weft while scrolling"
      wrapSticky={false}
      headerExtra={headerBadge}
      bodyId="wc-treadling-col-body"
      className={pinned ? 'space-y-2' : 'space-y-2.5'}
    >
      {weftPicks === 0 ? (
        <p className="text-xs text-muted-foreground">
          This draft has no treadling or weft picks yet.
        </p>
      ) : (
        <div
          className={`overflow-y-auto overflow-x-auto overscroll-contain pr-1 ${
            pinned
              ? 'max-h-[28vh] sm:max-h-[34vh] md:max-h-[calc(100vh-9.5rem)]'
              : 'max-h-[42vh] md:max-h-[calc(100vh-9.5rem)]'
          }`}
        >
          <div className="inline-flex items-start gap-1.5 min-w-full">
            <div className="flex flex-col">
              {/* Treadle column numbers header */}
              <div className="sticky top-0 z-10 flex items-center gap-1.5 bg-card pb-1 border-b border-border/60">
                <span className="w-6 shrink-0 text-right font-mono text-[9px] font-semibold text-muted-foreground">
                  #
                </span>
                <div
                  className="grid shrink-0"
                  style={{ gridTemplateColumns: `repeat(${treadles}, ${CELL}px)` }}
                >
                  {Array.from({ length: treadles }, (_, t) => (
                    <span
                      key={t}
                      className="flex items-center justify-center font-mono text-[9px] font-semibold text-muted-foreground tabular-nums"
                      style={{ width: CELL, height: 14 }}
                      title={`Treadle ${t + 1}`}
                    >
                      {t + 1}
                    </span>
                  ))}
                </div>
                <span className="w-[22px] shrink-0 text-center font-body text-[9px] font-semibold uppercase tracking-wider text-primary">
                  Weft
                </span>
              </div>

              {doubleWidth && (
                <div className="flex items-center gap-1.5 pt-1">
                  <span className="w-6 shrink-0" />
                  <div
                    className="grid overflow-hidden rounded border border-border"
                    style={{ gridTemplateColumns: `repeat(${treadles}, ${CELL}px)` }}
                  >
                    {treadleLayers.map((layer, t) => (
                      <span
                        key={t}
                        className={`flex items-center justify-center border-[0.5px] border-border/40 font-mono text-[9px] font-bold leading-none ${
                          layer === 'T'
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground'
                        }`}
                        style={{ width: CELL, height: 14 }}
                      >
                        {layer}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Pick rows: Pick #, Treadle cells, Weft color swatch */}
              <div className="mt-1 space-y-0.5">
                {Array.from({ length: weftPicks }, (_, pickIdx) => {
                  const rowTreadling = treadling[pickIdx] || [];
                  const pickTreadles = picks[pickIdx] || [];
                  const color = weftColors[pickIdx] || '#e8b4c8';
                  const yarnName = yarnNameFor(yarnDetails, color);
                  const isActive = !isCompleted && pickIdx === currentBasePick;

                  return (
                    <button
                      key={pickIdx}
                      type="button"
                      onClick={() => onJumpPick?.(pickIdx)}
                      aria-current={isActive ? 'step' : undefined}
                      title={`Pick ${pickIdx + 1}${
                        pickTreadles.length ? ` · Treadle ${pickTreadles.join('+')}` : ''
                      }${yarnName ? ` · ${yarnName}` : ''}`}
                      className={`flex w-full items-center gap-1.5 rounded-md px-0.5 py-0.5 text-left transition-colors ${
                        isActive
                          ? 'bg-primary/15 ring-1 ring-primary'
                          : 'hover:bg-muted/50'
                      }`}
                    >
                      <span
                        className={`w-6 shrink-0 text-right font-mono text-[10px] tabular-nums ${
                          isActive ? 'font-bold text-primary' : 'text-muted-foreground'
                        }`}
                      >
                        {pickIdx + 1}
                      </span>

                      <div
                        className="grid shrink-0 overflow-hidden rounded border border-border"
                        style={{ gridTemplateColumns: `repeat(${treadles}, ${CELL}px)` }}
                      >
                        {Array.from({ length: treadles }, (_, t) => {
                          const pressed = Boolean(rowTreadling[t]);
                          const isBox = cellDisplayMode === 'box';
                          const cellSymbol = !pressed
                            ? ''
                            : cellDisplayMode === 'x'
                              ? 'x'
                              : String(t + 1);
                          return (
                            <span
                              key={t}
                              style={{
                                width: CELL,
                                height: CELL,
                                background: pressed && isBox ? 'hsl(var(--treadling-fill))' : 'transparent',
                                border: '0.5px solid hsl(var(--border) / 0.45)',
                                boxSizing: 'border-box',
                              }}
                              className={`relative flex items-center justify-center font-mono font-bold leading-none ${
                                cellDisplayMode === 'x' ? 'text-[11px]' : 'text-[9px]'
                              } ${isBox ? 'text-white' : 'text-foreground'}`}
                            >
                              {pressed && !isBox && (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 opacity-15"
                                  style={{ background: 'hsl(var(--treadling-fill))' }}
                                />
                              )}
                              {cellSymbol && <span className="relative z-10">{cellSymbol}</span>}
                            </span>
                          );
                        })}
                      </div>

                      <span
                        className="shrink-0 rounded border border-border"
                        style={{ width: 22, height: CELL, background: color }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {brackets.length > 0 && (
              <div className="pt-[24px] shrink-0">
                <RepeatBrackets
                  brackets={brackets}
                  count={weftPicks}
                  direction="vertical"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </CompanionSection>
  );
}
