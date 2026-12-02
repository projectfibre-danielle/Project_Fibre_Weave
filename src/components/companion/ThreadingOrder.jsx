import React, { useState } from 'react';
import { detectRepeat, threadingOrder } from '@/lib/companionPlans';

export default function ThreadingOrder({ threading, warpEnds, currentEnd, brackets = [], threadingRepeats = '' }) {
  const [openBracket, setOpenBracket] = useState(null);
  const ends = threadingOrder(threading, warpEnds);
  // Warp end 1 is the rightmost end, so the row is drawn from the last end leftwards.
  const order = [...ends].reverse();
  const repeat = detectRepeat(ends);
  const activeIndex = order.length ? order.length - 1 - currentEnd : -1;
  // A count set by hand has no marked range yet, so the whole threading stands in for it.
  const counted = parseFloat(String(threadingRepeats).replace(/[^\d.]/g, ''));
  const marks = brackets.length || !ends.length
    ? brackets
    : [{ start: 0, end: ends.length - 1, count: Number.isFinite(counted) ? counted : 1, label: threadingRepeats }];
  const shown = openBracket !== null ? marks[openBracket] : null;
  const shownSpan = shown ? Math.max(0, shown.end - shown.start + 1) : 0;

  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-3">
        <h2 className="font-heading text-lg font-bold text-foreground">Threading order</h2>
        <p className="text-xs text-muted-foreground">
          The shaft each warp end goes through, read right to left from end 1.
        </p>
      </div>

      {repeat.count > 1 && (
        <p className="mb-3 rounded-lg bg-accent px-3 py-2 text-xs font-heading font-semibold text-accent-foreground">
          Threading repeats every {repeat.period} ends · {repeat.count} times
        </p>
      )}

      {(marks.length > 0 || threadingRepeats) && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {marks.map((bracket, index) => {
            const open = openBracket === index;
            return (
              <button
                key={index}
                type="button"
                aria-expanded={open}
                onClick={() => setOpenBracket(open ? null : index)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-heading font-semibold transition-colors ${
                  open
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-accent text-accent-foreground hover:bg-accent/70'
                }`}
              >
                Ends {bracket.start + 1}–{bracket.end + 1} · {bracket.label || `${bracket.count}x`}
              </button>
            );
          })}
          {threadingRepeats ? (
            <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-heading font-semibold text-secondary-foreground">
              Threading repeats · {String(threadingRepeats).replace(/x$/i, '')}x
            </span>
          ) : null}
        </div>
      )}

      {shown && (
        <p className="mb-3 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-[11px] font-heading font-semibold text-foreground">
          Ends {shown.start + 1}–{shown.end + 1} repeat {shown.count === 1 ? 'once' : `${shown.count} times`} ·
          {' '}{shownSpan} ends each time · {shownSpan * shown.count} ends in all
        </p>
      )}

      {order.length === 0 ? (
        <p className="text-sm text-muted-foreground">This draft has no warp ends yet.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(2rem,1fr))] gap-1">
          {order.map((shaft, index) => {
            const endIndex = order.length - 1 - index;
            const active = index === activeIndex;
            const marked = shown && endIndex >= shown.start && endIndex <= shown.end;
            const state = active
              ? 'border-primary bg-primary text-primary-foreground'
              : shaft
                ? 'border-border bg-muted/40 text-foreground'
                : 'border-dashed border-border bg-transparent text-muted-foreground';
            return (
              <div
                key={index}
                title={`End ${endIndex + 1}${shaft ? ` · shaft ${shaft}` : ' · not threaded'}`}
                className={`flex h-8 items-center justify-center rounded-md border font-heading text-xs font-semibold ${state} ${
                  marked && !active ? 'ring-2 ring-primary/60' : ''
                }`}
              >
                {shaft || '·'}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
