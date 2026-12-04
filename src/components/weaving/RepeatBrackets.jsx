import React from 'react';
import { assignHorizontalBracketLanes } from '@/lib/threadingRepeats';

const CELL = 18;
const LANE = 22;

// Draws the repeat marks over a bracketed range of ends or picks.
// `mirror` measures the range from the right, because the threading is read right to left.
// `flip` turns a horizontal bracket upside down, legs up with its count underneath.
export default function RepeatBrackets({
  brackets = [],
  count = 0,
  direction = 'horizontal',
  mirror = false,
  flip = false,
  onRemove,
  forExport = false,
}) {
  if (!brackets.length || !count) return null;
  const horizontal = direction === 'horizontal';
  const positionedBrackets = horizontal
    ? assignHorizontalBracketLanes(brackets)
    : brackets;
  // A printed export needs the deep brand plum so the marks stay legible on paper.
  const edge = forExport ? 'border-bracket' : 'border-primary';
  const ink = forExport ? 'text-bracket' : 'text-primary';
  const lanes = Math.max(...positionedBrackets.map((bracket) => bracket.lane || 0)) + 1;

  return (
    <div
      className="relative select-none"
      style={horizontal
        ? { width: count * CELL + 2, height: LANE * lanes }
        : { width: 34, height: count * CELL }}
    >
      {positionedBrackets.map((bracket, index) => {
        const span = Math.max(0, bracket.end - bracket.start + 1);
        const style = horizontal
          ? {
            left: (mirror ? count - 1 - bracket.end : bracket.start) * CELL + 1,
            width: span * CELL,
            top: (bracket.lane || 0) * LANE,
          }
          : {
            top: bracket.start * CELL,
            height: span * CELL,
            left: 0,
          };
        return (
          <button
            key={`${bracket.start}-${bracket.end}-${index}`}
            type="button"
            onClick={onRemove ? () => onRemove(index) : undefined}
            title={onRemove ? 'Tap to remove this bracket' : undefined}
            className={`absolute flex ${horizontal ? 'flex-col items-center' : 'flex-row items-center'} ${
              onRemove ? 'cursor-pointer' : 'cursor-default'
            }`}
            style={style}
          >
            {horizontal ? (
              flip ? (
                <>
                  <span className={`h-1.5 w-full rounded-t-sm border-l-2 border-r-2 border-t-2 ${edge}`} />
                  <span className={`mt-0.5 font-body text-[9px] font-semibold leading-none ${ink}`}>
                    {bracket.label || `${bracket.count}x`}
                  </span>
                </>
              ) : (
                <>
                  <span className={`font-body text-[9px] font-semibold leading-none ${ink}`}>
                    {bracket.label || `${bracket.count}x`}
                  </span>
                  <span className={`mt-0.5 h-1.5 w-full rounded-b-sm border-b-2 border-l-2 border-r-2 ${edge}`} />
                </>
              )
            ) : (
              <>
                {/* The long side of the bracket faces the weft, with the count on its far side */}
                <span className={`mr-0.5 h-full w-1.5 rounded-l-sm border-b-2 border-r-2 border-t-2 ${edge}`} />
                <span className={`font-body text-[9px] font-semibold leading-none ${ink}`}>
                  {bracket.label || `${bracket.count}x`}
                </span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
