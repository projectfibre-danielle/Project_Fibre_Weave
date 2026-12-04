import React, { useMemo } from 'react';

const CELL = 18;

export default function DrawdownGrid({ threading, tieUp, treadling, warpColors, weftColors, warpEnds, weftPicks, sinkingShaft = false, countermarch = false, tieUpStates = [], mirror = false }) {
  const drawdown = useMemo(() => {
    const grid = [];
    for (let pick = 0; pick < weftPicks; pick++) {
      const row = [];
      for (let end = 0; end < warpEnds; end++) {
        // Find which shaft this end is on
        let shaft = -1;
        for (let s = 0; s < (threading[end]?.length || 0); s++) {
          if (threading[end]?.[s]) { shaft = s; break; }
        }
        // A pick can press more than one treadle, so gather every treadle it uses
        const pressed = [];
        for (let t = 0; t < (treadling[pick]?.length || 0); t++) {
          if (treadling[pick]?.[t]) pressed.push(t);
        }
        // Rising shafts lift the tied shafts; sinking shafts lift the ones left untied.
        // A countermarch loom lifts exactly the shafts tied as lifted, and sinks the rest.
        const tied = shaft >= 0 && pressed.some((t) => !!tieUp[t]?.[shaft]);
        const lifted = shaft >= 0 && pressed.some((t) => tieUpStates?.[t]?.[shaft] === 1);
        const warpUp = countermarch
          ? lifted
          : shaft >= 0 && pressed.length > 0 && (sinkingShaft ? !tied : tied);
        row.push(warpUp);
      }
      grid.push(row);
    }
    return grid;
  }, [threading, tieUp, treadling, warpEnds, weftPicks, sinkingShaft, countermarch, tieUpStates]);

  // Threading is read right to left, so the cloth is drawn with warp end 1 on the right.
  const shownRows = useMemo(
    () => (mirror ? drawdown.map((row) => [...row].reverse()) : drawdown),
    [drawdown, mirror]
  );

  return (
    <div className="flex flex-col items-start">
      <span
        className="flex justify-center whitespace-nowrap text-xs font-body font-semibold text-primary mb-1 uppercase tracking-wider"
        style={{ width: warpEnds * CELL + 2 }}
      >
        Drawdown
      </span>
      <div
        className="border border-border rounded-md overflow-hidden"
        style={{ display: 'grid', gridTemplateColumns: `repeat(${warpEnds}, ${CELL}px)` }}
      >
        {shownRows.map((row, pick) =>
          row.map((warpUp, column) => {
            const end = mirror ? warpEnds - 1 - column : column;
            const color = warpUp ? (warpColors[end] || '#2d1f3d') : (weftColors[pick] || '#e8b4c8');
            const sameAbove = pick > 0 && shownRows[pick - 1][column] === warpUp;
            const sameBelow = pick < weftPicks - 1 && shownRows[pick + 1][column] === warpUp;
            const sameLeft  = column > 0 && row[column - 1] === warpUp;
            const sameRight = column < warpEnds - 1 && row[column + 1] === warpUp;
            const borderTop    = sameAbove ? 'none' : '0.5px solid rgba(0,0,0,0.25)';
            const borderBottom = sameBelow ? 'none' : '0.5px solid rgba(0,0,0,0.25)';
            const borderLeft   = sameLeft  ? 'none' : '0.5px solid rgba(0,0,0,0.25)';
            const borderRight  = sameRight ? 'none' : '0.5px solid rgba(0,0,0,0.25)';
            return (
              <div
                key={`${pick}-${column}`}
                style={{
                  width: CELL,
                  height: CELL,
                  background: color,
                  borderTop,
                  borderBottom,
                  borderLeft,
                  borderRight,
                }}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
