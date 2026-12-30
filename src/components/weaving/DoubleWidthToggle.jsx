import React from 'react';
import { Check } from 'lucide-react';

export default function DoubleWidthToggle({
  checked,
  onChange,
  readOnly = false,
  compact = false,
}) {
  return (
    <button
      type="button"
      disabled={readOnly}
      onClick={onChange}
      aria-pressed={Boolean(checked)}
      title="Double width — fold cloth to weave twice as wide as your reed (enables T / B treadle toggles above tie-up, Fold side in Draft settings, and split Top / Bottom drawdown)"
      className={`flex items-center rounded-full border font-body font-medium transition-colors whitespace-nowrap ${
        compact ? 'gap-1 px-1.5 py-0.5 text-[10px]' : 'gap-1.5 px-2.5 py-1 text-xs'
      } ${
        checked
          ? 'border-primary bg-primary text-primary-foreground'
          : compact
            ? 'border-border text-muted-foreground hover:border-primary/40'
            : 'border-primary/30 text-primary hover:bg-primary/10'
      } ${readOnly ? 'cursor-default' : ''}`}
    >
      <span
        className={`flex h-3 w-3 items-center justify-center rounded-[3px] border ${
          checked
            ? 'border-primary-foreground bg-primary-foreground/20'
            : compact
              ? 'border-muted-foreground/50'
              : 'border-primary/50'
        }`}
      >
        {checked && <Check className="h-2.5 w-2.5" />}
      </span>
      Double width
    </button>
  );
}
