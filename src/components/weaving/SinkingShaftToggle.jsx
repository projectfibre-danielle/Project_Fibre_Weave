import React from 'react';
import { Check } from 'lucide-react';

export default function SinkingShaftToggle({ checked, onChange, readOnly = false }) {
  return (
    <button
      type="button"
      disabled={readOnly}
      onClick={onChange}
      title="Sinking shaft loom — the drawdown lifts the shafts that are not tied"
      className={`flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-heading font-semibold transition-colors ${
        checked
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border text-muted-foreground hover:border-primary/40'
      } ${readOnly ? 'cursor-default' : ''}`}
    >
      <span
        className={`flex items-center justify-center w-3 h-3 rounded-[3px] border ${
          checked ? 'border-primary-foreground bg-primary-foreground/20' : 'border-muted-foreground/50'
        }`}
      >
        {checked && <Check className="w-2.5 h-2.5" />}
      </span>
      Sinking Shaft Loom
    </button>
  );
}
