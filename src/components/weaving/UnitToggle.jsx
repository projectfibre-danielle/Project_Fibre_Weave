import React from 'react';
import { cn } from '@/lib/utils';

// A small segmented control for picking a measurement unit.
export default function UnitToggle({ value, onChange, options, className }) {
  return (
    <div className={cn('inline-flex shrink-0 rounded-full border border-border bg-muted/40 p-0.5', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'rounded-full px-2.5 py-1 text-[11px] font-heading font-semibold transition-colors',
            value === option.value
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
