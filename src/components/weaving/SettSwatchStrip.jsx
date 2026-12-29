import React from 'react';
import { getExpandedSettEntries } from '@/lib/tartanSett';

// Reusable proportional horizontal swatch strip for warp/weft setts and presets.
// Works cleanly on screen and in white-paper print layouts.
export default function SettSwatchStrip({
  entries = [],
  repeatMode = 'exact',
  heightClass = 'h-5',
  label = '',
  printSafe = false,
  className = '',
}) {
  const blocks = getExpandedSettEntries(entries, repeatMode);
  const total = blocks.reduce((sum, b) => sum + b.count, 0);

  if (blocks.length === 0 || total <= 0) {
    return (
      <div
        className={`flex items-center justify-center rounded-md border border-dashed ${
          printSafe ? 'border-[#c9aec0] text-[#7a6173]' : 'border-border text-muted-foreground'
        } ${heightClass} px-2 text-[10px] ${className}`}
      >
        No colors
      </div>
    );
  }

  return (
    <div className={`w-full ${className}`}>
      {label ? (
        <div
          className={`mb-1 flex items-center justify-between text-[10px] font-medium uppercase tracking-wider ${
            printSafe ? 'text-[#5f4759]' : 'text-muted-foreground'
          }`}
        >
          <span>{label}</span>
          <span className="tabular-nums normal-case tracking-normal">
            {total} {total === 1 ? 'thread' : 'threads'}
          </span>
        </div>
      ) : null}
      <div
        className={`flex w-full overflow-hidden rounded-md border ${
          printSafe ? 'border-[#8a7080]/50' : 'border-border'
        } ${heightClass}`}
        role="img"
        aria-label={
          label
            ? `${label} swatch strip (${total} threads)`
            : `Sett swatch strip (${total} threads)`
        }
      >
        {blocks.map((block, idx) => (
          <div
            key={`${block.color}-${idx}`}
            title={`${block.name ? `${block.name} · ` : ''}${block.color} × ${block.count}`}
            className="h-full shrink-0"
            style={{
              width: `${(block.count / total) * 100}%`,
              backgroundColor: block.color,
            }}
          />
        ))}
      </div>
    </div>
  );
}
