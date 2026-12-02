import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Check } from 'lucide-react';

const EMPTY = { name: '', shafts: 4, treadles: 6, sinking_shaft: false, countermarch: false, multiple_treadles: false };

function ToggleRow({ label, hint, checked, onChange, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onChange}
      disabled={disabled}
      className={`flex w-full items-start gap-2 rounded-xl border p-2 text-left transition-colors ${
        disabled
          ? 'cursor-not-allowed border-border opacity-50'
          : checked
            ? 'border-primary bg-primary/10'
            : 'border-border hover:border-primary/40'
      }`}
    >
      <span
        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border ${
          checked ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/50'
        }`}
      >
        {checked && <Check className="h-3 w-3" />}
      </span>
      <span className="min-w-0">
        <span className="block font-heading text-xs font-semibold text-foreground">{label}</span>
        <span className="block text-[11px] leading-snug text-muted-foreground">{hint}</span>
      </span>
    </button>
  );
}

export default function LoomSettingForm({ open, onOpenChange, onSave, saving }) {
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (open) setForm(EMPTY);
  }, [open]);

  const handleSave = () => {
    onSave({
      name: form.name.trim() || 'My loom',
      shafts: Math.min(16, Math.max(2, parseInt(form.shafts, 10) || 4)),
      treadles: Math.min(16, Math.max(2, parseInt(form.treadles, 10) || 6)),
      sinking_shaft: !!form.sinking_shaft,
      countermarch: !!form.countermarch,
      multiple_treadles: !!form.multiple_treadles && !form.countermarch,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading text-primary">Save a loom setting 🧶</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Name</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="My floor loom"
              className="rounded-xl"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Shafts <span className="text-muted-foreground">(2–16)</span></Label>
              <Input
                type="number"
                min={2}
                max={16}
                value={form.shafts}
                onChange={(e) => setForm((f) => ({ ...f, shafts: e.target.value }))}
                className="rounded-xl"
              />
            </div>
            <div>
              <Label className="text-xs">Treadles <span className="text-muted-foreground">(2–16)</span></Label>
              <Input
                type="number"
                min={2}
                max={16}
                value={form.treadles}
                onChange={(e) => setForm((f) => ({ ...f, treadles: e.target.value }))}
                className="rounded-xl"
              />
            </div>
          </div>
          <ToggleRow
            label="Sinking Shaft Loom"
            hint="The drawdown lifts the shafts left untied."
            checked={form.sinking_shaft}
            onChange={() => setForm((f) => ({ ...f, sinking_shaft: !f.sinking_shaft }))}
          />
          <ToggleRow
            label="Countermarch Loom"
            hint="Every shaft is tied to every treadle, lifted or sunk."
            checked={form.countermarch}
            onChange={() =>
              setForm((f) =>
                f.countermarch
                  ? { ...f, countermarch: false }
                  : { ...f, countermarch: true, multiple_treadles: false }
              )
            }
          />
          <ToggleRow
            label="Tabletop/multiple treadle peddles at once"
            hint={
              form.countermarch
                ? 'Not available on a countermarch loom — one peddle per pick.'
                : 'A weft pick may lift more than one treadle.'
            }
            checked={form.multiple_treadles}
            disabled={form.countermarch}
            onChange={() => setForm((f) => ({ ...f, multiple_treadles: !f.multiple_treadles }))}
          />
          <Button onClick={handleSave} disabled={saving} className="w-full rounded-full">
            {saving ? 'Saving...' : 'Save loom setting ✨'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
