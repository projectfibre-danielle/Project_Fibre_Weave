import React from 'react';
import { Check } from 'lucide-react';

export default function MultiTreadleToggle({ checked, onChange, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onChange}
      disabled={disabled}
      title={
        disabled
          ? 'Not available on a countermarch loom — one treadle peddle per pick'
          : 'Allow more than one treadle peddle on the same weft pick'
      }
      className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-heading font-semibold transition-colors ${
        disabled
          ? 'cursor-not-allowed border-border text-muted-foreground opacity-50'
          : checked
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-primary/30 text-primary hover:bg-primary/10'
      }`}
    >
      <span
        className={`flex h-3 w-3 items-center justify-center rounded-[3px] border ${
          checked && !disabled ? 'border-primary-foreground bg-primary-foreground/20' : 'border-primary/50'
        }`}
      >
        {checked && !disabled && <Check className="h-2.5 w-2.5" />}
      </span>
      Tabletop/multiple treadle peddles at once
    </button>
  );
}
