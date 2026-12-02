import React, { useMemo, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Paintbrush } from 'lucide-react';
import { PRESET_COLORS } from '@/lib/colorPresets';
import { ombreColors, marledColors } from '@/lib/yarnEffects';

const DEFAULT_SECOND = '#c084cf';
const PREVIEW_COUNT = 24;

export default function ColorPicker({ color, onChange, label, unit, onArmEffect, onFillAll, swatches = PRESET_COLORS, swatchName, onClearSwatches }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('solid');
  const [secondColor, setSecondColor] = useState(DEFAULT_SECOND);

  const preview = useMemo(
    () => (mode === 'ombre'
      ? ombreColors(color, secondColor, PREVIEW_COUNT)
      : marledColors(color, secondColor, PREVIEW_COUNT)),
    [mode, color, secondColor]
  );

  const tab = (active) =>
    `rounded-full h-7 px-3 text-xs font-heading font-semibold ${
      active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
    }`;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 rounded-full border-border h-8 px-3">
          <div className="w-4 h-4 rounded-full border border-border shadow-inner" style={{ background: color }} />
          <span className="text-xs font-medium">{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="start">
        <div className="flex gap-1 mb-2">
          <button className={tab(mode === 'solid')} onClick={() => setMode('solid')}>Solid</button>
          <button className={tab(mode === 'ombre')} onClick={() => setMode('ombre')}>Ombré</button>
          <button className={tab(mode === 'marled')} onClick={() => setMode('marled')}>Marled</button>
        </div>

        {mode === 'solid' ? (
          <div className="space-y-2">
            <p className="text-xs font-heading font-bold text-muted-foreground flex items-center justify-between">
              <span>{swatchName ? `${swatchName}` : label}</span>
              {swatchName && onClearSwatches && (
                <button onClick={onClearSwatches} className="text-[11px] font-semibold text-primary hover:underline">
                  Back to presets
                </button>
              )}
            </p>
            <div className="grid grid-cols-6 gap-1.5">
              {swatches.map((c, i) => (
                <button
                  key={`${c}-${i}`}
                  className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 ${color === c ? 'border-primary ring-2 ring-primary/30 scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                  onClick={() => onChange(c)}
                />
              ))}
            </div>
            <div className="flex items-center gap-2 mt-2">
              <Paintbrush className="w-3.5 h-3.5 text-muted-foreground" />
              <Input
                type="color"
                value={color}
                onChange={(e) => onChange(e.target.value)}
                className="w-8 h-8 p-0 border-none cursor-pointer rounded-full"
              />
              <Input
                type="text"
                value={color}
                onChange={(e) => onChange(e.target.value)}
                className="rounded-full text-xs h-7 font-mono"
                placeholder="#hex"
              />
            </div>
            {onFillAll && (
              <Button
                variant="outline"
                className="rounded-full w-full h-8 border-primary/30 text-primary hover:bg-primary/10"
                onClick={() => { onFillAll(); setOpen(false); }}
              >
                Fill all {unit}
              </Button>
            )}
            <p className="text-[11px] text-muted-foreground italic pt-1">
              Pick a color, then tap or drag across the {unit} to paint it.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="font-heading text-xs text-muted-foreground">{mode === 'ombre' ? 'From' : 'Color A'}</Label>
                <Input
                  type="color"
                  value={color}
                  onChange={(e) => onChange(e.target.value)}
                  className="w-full h-8 p-0 border-none cursor-pointer rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <Label className="font-heading text-xs text-muted-foreground">{mode === 'ombre' ? 'To' : 'Color B'}</Label>
                <Input
                  type="color"
                  value={secondColor}
                  onChange={(e) => setSecondColor(e.target.value)}
                  className="w-full h-8 p-0 border-none cursor-pointer rounded-lg"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="font-heading text-xs text-muted-foreground">Sample</Label>
              <div className="flex rounded-md overflow-hidden border border-border">
                {preview.map((c, i) => (
                  <div key={i} className="h-6 flex-1" style={{ background: c }} />
                ))}
              </div>
            </div>

            <Button
              className="rounded-full w-full h-8"
              onClick={() => {
                onArmEffect({ mode, colorA: color, colorB: secondColor });
                setOpen(false);
              }}
            >
              Place on {label.toLowerCase()} ✨
            </Button>
            <p className="text-[11px] text-muted-foreground italic">
              Then drag across the {unit} where you want it — it fills exactly that span.
            </p>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
