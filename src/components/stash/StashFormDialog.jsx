import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CONSTRUCTIONS, FIBERS } from '@/lib/projectMath';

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

export default function StashFormDialog({ open, onOpenChange, initial, onSave, isSaving }) {
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (!open) return;
    setForm(initial
      ? {
        ...EMPTY,
        ...initial,
        grams: initial.grams ?? '',
        yards: initial.yards ?? '',
      }
      : EMPTY);
  }, [open, initial]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = () => {
    const grams = parseFloat(form.grams);
    const yards = parseFloat(form.yards);
    onSave({
      name: form.name.trim() || 'Untitled yarn',
      color_name: form.color_name.trim(),
      color_hex: form.color_hex,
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
            A color of a yarn, with how much of it you have on hand.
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

          <div className="flex items-end gap-2">
            <div className="flex-1 space-y-1">
              <Label htmlFor="stash-color-name" className="text-xs">Yarn color</Label>
              <Input
                id="stash-color-name"
                value={form.color_name}
                onChange={(event) => set('color_name', event.target.value)}
                placeholder="Rosewood"
                className="h-9 rounded-xl text-sm"
              />
            </div>
            <input
              type="color"
              aria-label="Yarn color swatch"
              value={form.color_hex || '#e8b4c8'}
              onChange={(event) => set('color_hex', event.target.value)}
              className="h-9 w-12 shrink-0 rounded-lg border border-border bg-transparent p-0.5"
            />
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
