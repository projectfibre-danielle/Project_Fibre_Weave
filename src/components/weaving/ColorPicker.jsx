import React, { useEffect, useMemo, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowRightLeft, Copy, Paintbrush } from 'lucide-react';
import { PRESET_COLORS } from '@/lib/colorPresets';
import { marledColors, ombreColors, parseYarnEffect, solidHex } from '@/lib/yarnEffects';

const DEFAULT_SECOND = '#c084cf';
const PREVIEW_COUNT = 24;

export default function ColorPicker({
  color,
  onChange,
  label,
  unit,
  onArmEffect,
  onFillAll,
  onCopyToBoth,
  onCopySequence,
  copySequenceLabel,
  swatches = PRESET_COLORS,
  swatchName,
  onClearSwatches,
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('solid');
  const [secondColor, setSecondColor] = useState(DEFAULT_SECOND);

  const activeEffect = useMemo(() => parseYarnEffect(color), [color]);
  const primaryHex = activeEffect.colorA || solidHex(color, '#2d1f3d');

  useEffect(() => {
    if (activeEffect.mode !== 'solid' && activeEffect.colorB) {
      setSecondColor(activeEffect.colorB);
    }
  }, [activeEffect.mode, activeEffect.colorB]);

  const preview = useMemo(
    () => (mode === 'ombre'
      ? ombreColors(primaryHex, secondColor, PREVIEW_COUNT)
      : marledColors(primaryHex, secondColor, PREVIEW_COUNT)),
    [mode, primaryHex, secondColor]
  );

  const tab = (active) =>
    `rounded-full h-7 px-3 text-xs font-body font-medium transition-colors ${
      active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
    }`;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 rounded-full border-border h-8 px-3">
          <div className="w-4 h-4 rounded-full border border-border shadow-inner" style={{ background: color }} />
          <span className="font-body text-xs font-medium">{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="start">
        <div className="flex gap-1 mb-2">
          <button type="button" className={tab(mode === 'solid')} onClick={() => setMode('solid')}>Solid</button>
          <button type="button" className={tab(mode === 'ombre')} onClick={() => setMode('ombre')}>Ombré</button>
          <button type="button" className={tab(mode === 'marled')} onClick={() => setMode('marled')}>Marled</button>
        </div>

        {mode === 'solid' ? (
          <div className="space-y-2">
            <p className="text-xs font-body font-semibold text-muted-foreground flex items-center justify-between">
              <span>{swatchName ? `${swatchName}` : label}</span>
              {swatchName && onClearSwatches && (
                <button type="button" onClick={onClearSwatches} className="text-[11px] font-body font-semibold text-primary hover:underline">
                  Back to presets
                </button>
              )}
            </p>
            {swatches.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-muted/20 px-3 py-3 text-center text-[11px] font-body text-muted-foreground">
                No colors in this palette yet. Pick a color below or switch back to presets.
              </p>
            ) : (
              <div className="grid grid-cols-6 gap-1.5">
                {swatches.map((c, i) => (
                  <button
                    type="button"
                    key={`${c}-${i}`}
                    className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 ${color === c ? 'border-primary ring-2 ring-primary/30 scale-110' : 'border-border/50'}`}
                    style={{ background: c }}
                    onClick={() => onChange(c)}
                  />
                ))}
              </div>
            )}
            {activeEffect.mode !== 'solid' ? (
              <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 px-2.5 py-1.5">
                <span className="h-4 w-4 shrink-0 rounded-full border border-border" style={{ background: color }} />
                <span className="font-body text-[11px] text-foreground capitalize">
                  {activeEffect.mode} yarn selected
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 mt-2">
                <Paintbrush className="w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  type="color"
                  value={primaryHex}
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
            )}
            {onFillAll && (
              <Button
                variant="outline"
                className="rounded-full w-full h-8 border-primary/30 text-primary hover:bg-primary/10"
                onClick={() => { onFillAll(); setOpen(false); }}
              >
                Fill all {unit}
              </Button>
            )}
            {onCopyToBoth && (
              <Button
                type="button"
                variant="outline"
                className="rounded-full w-full h-8 gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
                onClick={() => { onCopyToBoth(); }}
              >
                <Copy className="w-3.5 h-3.5" />
                Copy to Both Warp &amp; Weft
              </Button>
            )}
            {onCopySequence && copySequenceLabel && (
              <div className="pt-2 mt-1 border-t border-border/70">
                <Button
                  type="button"
                  variant="secondary"
                  className="rounded-full w-full h-8 gap-1.5 text-xs font-medium"
                  onClick={() => { onCopySequence(); setOpen(false); }}
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  {copySequenceLabel}
                </Button>
              </div>
            )}
            <p className="text-[11px] font-body text-muted-foreground italic pt-1">
              Pick a color or stash swatch, then tap or drag across the {unit} to paint it.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="font-body text-xs text-muted-foreground">{mode === 'ombre' ? 'From' : 'Color A'}</Label>
                <Input
                  type="color"
                  value={primaryHex}
                  onChange={(e) => onChange(e.target.value)}
                  className="w-full h-8 p-0 border-none cursor-pointer rounded-lg"
                />
              </div>
              <div className="space-y-1">
                <Label className="font-body text-xs text-muted-foreground">{mode === 'ombre' ? 'To' : 'Color B'}</Label>
                <Input
                  type="color"
                  value={secondColor}
                  onChange={(e) => setSecondColor(e.target.value)}
                  className="w-full h-8 p-0 border-none cursor-pointer rounded-lg"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="font-body text-xs text-muted-foreground">Sample</Label>
              <div className="flex rounded-md overflow-hidden border border-border">
                {preview.map((c, i) => (
                  <div key={i} className="h-6 flex-1" style={{ background: c }} />
                ))}
              </div>
            </div>

            <Button
              type="button"
              className="rounded-full w-full h-8"
              onClick={() => {
                onArmEffect({ mode, colorA: primaryHex, colorB: secondColor });
                setOpen(false);
              }}
            >
              Place on {label.toLowerCase()} ✨
            </Button>
            {onFillAll && (
              <Button
                type="button"
                variant="outline"
                className="rounded-full w-full h-8 border-primary/30 text-primary hover:bg-primary/10"
                onClick={() => {
                  onFillAll({ mode, colorA: primaryHex, colorB: secondColor });
                  setOpen(false);
                }}
              >
                Fill all {unit}
              </Button>
            )}
            <p className="text-[11px] font-body text-muted-foreground italic">
              Use &ldquo;Fill all {unit}&rdquo; to apply right away, or tap &ldquo;Place on {label.toLowerCase()}&rdquo; and drag across the {unit} you want.
            </p>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
