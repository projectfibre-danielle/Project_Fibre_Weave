import React from 'react';
import { Check } from 'lucide-react';

export default function MultiTreadleToggle({
  checked,
  onChange,
  disabled = false,
  readOnly = false,
  compact = false,
}) {
  const isDisabled = disabled || readOnly;
  const active = Boolean(checked && !disabled);

  return (
    <button
      type="button"
      onClick={onChange}
      disabled={isDisabled}
      aria-pressed={active}
      title={
        disabled
          ? 'Not available on a countermarch loom — one treadle peddle per pick'
          : 'Tabletop / multiple treadles — allow more than one treadle on the same weft pick'
      }
      className={`flex items-center rounded-full border font-body font-medium transition-colors whitespace-nowrap ${
        compact ? 'gap-1 px-1.5 py-0.5 text-[10px]' : 'gap-1.5 px-2.5 py-1 text-xs'
      } ${
        disabled
          ? 'cursor-not-allowed border-border text-muted-foreground opacity-50'
          : active
            ? 'border-primary bg-primary text-primary-foreground'
            : compact
              ? 'border-border text-muted-foreground hover:border-primary/40'
              : 'border-primary/30 text-primary hover:bg-primary/10'
      } ${readOnly && !disabled ? 'cursor-default' : ''}`}
    >
      <span
        className={`flex h-3 w-3 items-center justify-center rounded-[3px] border ${
          active
            ? 'border-primary-foreground bg-primary-foreground/20'
            : compact
              ? 'border-muted-foreground/50'
              : 'border-primary/50'
        }`}
      >
        {active && <Check className="h-2.5 w-2.5" />}
      </span>
      Tabletop / multiple treadles
    </button>
  );
}
