import React, { useState } from 'react';
import { assignBracketLanes } from '@/lib/threadingRepeats';
import CompanionSection from '@/components/companion/CompanionSection';

export default function PickSequence({
  picks,
  current,
  brackets = [],
  shuttleByPick = null,
  onJump,
  collapsed = false,
  onToggleCollapse,
}) {
  const [openBracket, setOpenBracket] = useState(null);

  if (!picks.length) {
    return (
      <CompanionSection
        title="Treadling sequence"
        collapsedSummary="No picks yet"
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        bodyId="wc-pick-seq-body"
      >
        <p className="text-sm text-muted-foreground">
          This draft has no treadling yet. Add it in the editor and save, then come back.
        </p>
      </CompanionSection>
    );
  }

  // Order bracket pills left-to-right (outer/left tier first -> inner/right tier next) and top-to-bottom.
  const marks = assignBracketLanes(brackets).sort(
    (a, b) => (b.lane || 0) - (a.lane || 0) || a.start - b.start
  );
  const maxLane = marks.length ? Math.max(...marks.map((m) => m.lane || 0)) : 0;
  const shown = openBracket !== null ? marks[openBracket] : null;
  const shownSpan = shown ? Math.max(0, shown.end - shown.start + 1) : 0;

  return (
    <CompanionSection
      title="Treadling sequence"
      subtitle="Tap a pick to jump to it. Reads top to bottom and left to right across nested repeats."
      collapsedSummary={`${picks.length} weft ${picks.length === 1 ? 'pick' : 'picks'}`}
      collapsed={collapsed}
      onToggleCollapse={onToggleCollapse}
      bodyId="wc-pick-seq-body"
    >
      {marks.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {marks.map((bracket, index) => {
            const open = openBracket === index;
            const tierLabel = maxLane > 0
              ? `Tier ${maxLane - (bracket.lane || 0) + 1}${bracket.lane === maxLane ? ' · Left' : bracket.lane === 0 ? ' · Right' : ''} · `
              : '';
            return (
              <button
                key={index}
                type="button"
                aria-expanded={open}
                onClick={() => setOpenBracket(open ? null : index)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-body font-semibold transition-colors ${
                  open
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-accent text-accent-foreground hover:bg-accent/70'
                }`}
              >
                {tierLabel}Picks {bracket.start + 1}–{bracket.end + 1} · {bracket.label || `${bracket.count}x`}
              </button>
            );
          })}
        </div>
      )}

      {shown && (
        <p className="mb-3 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-[11px] font-body font-semibold text-foreground">
          Picks {shown.start + 1}–{shown.end + 1} repeat {shown.count === 1 ? 'once' : `${shown.count} times`} ·
          {' '}{shownSpan} picks each time · {shownSpan * shown.count} picks in all
        </p>
      )}

      <div className="flex flex-wrap gap-1.5">
        {picks.map((treadles, index) => {
          const active = index === current;
          const done = index < current;
          const marked = shown && index >= shown.start && index <= shown.end;
          const state = active
            ? 'border-primary bg-primary text-primary-foreground shadow-md'
            : done
              ? 'border-border bg-muted text-muted-foreground'
              : 'border-border bg-card text-foreground hover:border-primary/40';
          const step = shuttleByPick?.[index];
          return (
            <button
              key={index}
              type="button"
              onClick={() => onJump(index)}
              title={step ? `Pick ${index + 1} · ${step.layer} · ${step.arrow} ${step.route}` : `Pick ${index + 1}`}
              className={`flex h-11 min-w-[2.5rem] px-1 flex-col items-center justify-center rounded-lg border font-body font-semibold tabular-nums transition-colors ${state} ${
                marked && !active ? 'ring-2 ring-primary/60' : ''
              }`}
            >
              <span className="text-[9px] font-normal opacity-70">{index + 1}</span>
              <span className="text-xs leading-tight">{treadles.length ? treadles.join('+') : '·'}</span>
              {step && (
                <span className="text-[9px] leading-none opacity-85">
                  {step.layer} {step.arrow}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </CompanionSection>
  );
}
