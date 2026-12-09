import React from 'react';
import { Check } from 'lucide-react';

export default function DoubleWidthToggle({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={onChange}
      aria-pressed={checked}
      title="Double Width — show T/B treadle layer toggles above tie-up, split drawdown into Top (top-right) and Bottom (bottom-left), and double reed sleying"
      className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-body font-medium transition-colors ${
        checked
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-primary/30 text-primary hover:bg-primary/10'
      }`}
    >
      <span
        className={`flex h-3 w-3 items-center justify-center rounded-[3px] border ${
          checked ? 'border-primary-foreground bg-primary-foreground/20' : 'border-primary/50'
        }`}
      >
        {checked && <Check className="h-2.5 w-2.5" />}
      </span>
      Double Width
    </button>
  );
}
