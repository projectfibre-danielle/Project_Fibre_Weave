import React, { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CONSTRUCTIONS, FIBERS } from '@/lib/projectMath';
import { marledColor, marledColors, ombreColor, ombreColors, parseYarnEffect } from '@/lib/yarnEffects';

const EMPTY = {
  name: '',
  color_name: '',
  color_hex: '#e8b4c8',
  fiber: '',
  construction: '',
  wpi: '',
  grams: '',
  yards: '',
  notes: '',
};

const COLOR_MODES = [
  { id: 'solid', label: 'Solid' },
  { id: 'ombre', label: 'Ombré' },
  { id: 'marled', label: 'Marled' },
];

export default function StashFormDialog({ open, onOpenChange, initial, onSave, isSaving }) {
  const [form, setForm] = useState(EMPTY);
  const [colorMode, setColorMode] = useState('solid');
  const [colorA, setColorA] = useState('#e8b4c8');
  const [colorB, setColorB] = useState('#2d1f3d');

  useEffect(() => {
    if (!open) return;
    if (initial) {
      const parsed = parseYarnEffect(initial.color_hex);
      setForm({
        ...EMPTY,
        ...initial,
        grams: initial.grams ?? '',
        yards: initial.yards ?? '',
      });
      setColorMode(parsed.mode);
      setColorA(parsed.colorA);
      setColorB(parsed.colorB);
    } else {
      setForm(EMPTY);
      setColorMode('solid');
      setColorA('#e8b4c8');
      setColorB('#2d1f3d');
    }
  }, [open, initial]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const resolvedColorHex = useMemo(() => {
    if (colorMode === 'ombre') return ombreColor(colorA, colorB);
    if (colorMode === 'marled') return marledColor(colorA, colorB);
    return colorA;
  }, [colorMode, colorA, colorB]);

  const sampleSwatches = useMemo(() => {
    if (colorMode === 'ombre') return ombreColors(colorA, colorB, 16);
    if (colorMode === 'marled') return marledColors(colorA, colorB, 16);
    return [];
  }, [colorMode, colorA, colorB]);

  const submit = () => {
    const grams = parseFloat(form.grams);
    const yards = parseFloat(form.yards);
    onSave({
      name: form.name.trim() || 'Untitled yarn',
      color_name: form.color_name.trim(),
      color_hex: resolvedColorHex,
      fiber: form.fiber,
      construction: form.construction,
      wpi: form.wpi,
      grams: Number.isFinite(grams) ? grams : null,
      yards: Number.isFinite(yards) ? yards : null,
      notes: form.notes,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading">
            {initial ? 'Edit stash yarn' : 'Add to your stash'}
          </DialogTitle>
          <DialogDescription>
            Choose a solid, ombré, or marled yarn color and record how much you have on hand.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="stash-name" className="text-xs">Yarn name</Label>
            <Input
              id="stash-name"
              value={form.name}
              onChange={(event) => set('name', event.target.value)}
              placeholder="2/16 wool"
              className="h-9 rounded-xl text-sm"
            />
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="stash-color-name" className="text-xs">Yarn color</Label>
              <div className="flex items-center gap-1 rounded-full border border-border bg-background p-0.5" role="group" aria-label="Yarn color type">
                {COLOR_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setColorMode(m.id)}
                    className={`rounded-full px-2.5 py-0.5 font-body text-[11px] font-medium transition-colors ${
                      colorMode === m.id
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <Input
              id="stash-color-name"
              value={form.color_name}
              onChange={(event) => set('color_name', event.target.value)}
              placeholder={
                colorMode === 'ombre'
                  ? 'Rose to plum ombré'
                  : colorMode === 'marled'
                    ? 'Rosewood & plum marled'
                    : 'Rosewood'
              }
              className="h-9 rounded-xl bg-background text-sm"
            />

            {colorMode === 'solid' ? (
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Yarn solid color"
                  value={colorA}
                  onChange={(event) => setColorA(event.target.value)}
                  className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent p-0.5"
                />
                <Input
                  type="text"
                  aria-label="Yarn color hex"
                  value={colorA}
                  onChange={(event) => setColorA(event.target.value)}
                  placeholder="#e8b4c8"
                  className="h-9 rounded-xl bg-background font-mono text-xs"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="stash-color-a" className="text-[11px] text-muted-foreground">
                      {colorMode === 'ombre' ? 'From color' : 'Color A'}
                    </Label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="stash-color-a"
                        type="color"
                        value={colorA}
                        onChange={(event) => setColorA(event.target.value)}
                        className="h-8 w-10 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent p-0.5"
                      />
                      <Input
                        type="text"
                        value={colorA}
                        onChange={(event) => setColorA(event.target.value)}
                        className="h-8 rounded-lg bg-background font-mono text-[11px]"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="stash-color-b" className="text-[11px] text-muted-foreground">
                      {colorMode === 'ombre' ? 'To color' : 'Color B'}
                    </Label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="stash-color-b"
                        type="color"
                        value={colorB}
                        onChange={(event) => setColorB(event.target.value)}
                        className="h-8 w-10 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent p-0.5"
                      />
                      <Input
                        type="text"
                        value={colorB}
                        onChange={(event) => setColorB(event.target.value)}
                        className="h-8 rounded-lg bg-background font-mono text-[11px]"
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="block font-body text-[11px] text-muted-foreground">
                    {colorMode === 'ombre' ? 'Ombré preview' : 'Marled preview'}
                  </span>
                  <div className="flex h-5 overflow-hidden rounded-md border border-border">
                    {sampleSwatches.map((swatch, idx) => (
                      <div key={idx} className="flex-1" style={{ background: swatch }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <Label htmlFor="stash-wpi" className="text-xs">WPI</Label>
              <Input
                id="stash-wpi"
                value={form.wpi}
                onChange={(event) => set('wpi', event.target.value)}
                inputMode="numeric"
                placeholder="40"
                className="h-9 rounded-xl text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Fiber</Label>
              <Select value={form.fiber || undefined} onValueChange={(value) => set('fiber', value)}>
                <SelectTrigger className="h-9 rounded-xl text-sm">
                  <SelectValue placeholder="Fiber" />
                </SelectTrigger>
                <SelectContent>
                  {FIBERS.map((fiber) => (
                    <SelectItem key={fiber} value={fiber}>{fiber}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Ply</Label>
              <Select value={form.construction || undefined} onValueChange={(value) => set('construction', value)}>
                <SelectTrigger className="h-9 rounded-xl text-sm">
                  <SelectValue placeholder="Ply" />
                </SelectTrigger>
                <SelectContent>
                  {CONSTRUCTIONS.map((construction) => (
                    <SelectItem key={construction} value={construction}>{construction}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="stash-grams" className="text-xs">Grams on hand</Label>
              <Input
                id="stash-grams"
                value={form.grams}
                onChange={(event) => set('grams', event.target.value)}
                inputMode="decimal"
                placeholder="100"
                className="h-9 rounded-xl text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="stash-yards" className="text-xs">Yards on hand</Label>
              <Input
                id="stash-yards"
                value={form.yards}
                onChange={(event) => set('yards', event.target.value)}
                inputMode="decimal"
                placeholder="448"
                className="h-9 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="stash-notes" className="text-xs">Notes</Label>
            <Textarea
              id="stash-notes"
              value={form.notes}
              onChange={(event) => set('notes', event.target.value)}
              placeholder="Dye lot, where it came from..."
              className="min-h-[64px] resize-none rounded-xl text-sm"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-full">
            Cancel
          </Button>
          <Button onClick={submit} disabled={isSaving} className="rounded-full">
            {isSaving ? 'Saving...' : 'Save yarn'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
