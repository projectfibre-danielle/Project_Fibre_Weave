import React from 'react';

const CELL = 18;

function Span({ label, rows, forExport }) {
  // A printed export needs the deep brand plum so the marks stay legible on paper.
  const edge = forExport ? 'border-bracket' : 'border-primary';
  const ink = forExport ? 'text-bracket' : 'text-primary';
  return (
    <div className="flex items-start" style={{ height: rows * CELL }}>
      {/* The long side of the bracket faces the weft, with the count on its far side */}
      <span className={`h-full w-1.5 rounded-l-sm border-b-2 border-r-2 border-t-2 ${edge}`} />
      <span className={`ml-0.5 w-4 shrink-0 font-body text-[9px] font-semibold leading-none ${ink}`}>{label}</span>
    </div>
  );
}

// The treadling repeats as brackets down the treadling: one bracket over the whole
// treadling for each full repeat, then one over the part of a repeat still needed.
// 2.5 repeats reads as a full-length "2x" bracket and a half-length "1x" bracket.
export default function TreadlingRepeatBrackets({ parts = null, weftPicks = 0, forExport = false }) {
  if (!parts || !weftPicks || parts.full < 1) return null;
  const partialRows = parts.partial > 0.01 ? Math.max(1, Math.round(weftPicks * parts.partial)) : 0;

  return (
    <div className="flex select-none gap-0.5">
      <Span label={`${parts.full}x`} rows={weftPicks} forExport={forExport} />
      {partialRows > 0 && <Span label="1x" rows={partialRows} forExport={forExport} />}
    </div>
  );
}
