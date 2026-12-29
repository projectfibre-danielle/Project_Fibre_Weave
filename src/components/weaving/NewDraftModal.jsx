import React, { useState, useEffect, useRef } from 'react';
import { loomSettingsApi } from '@/lib/supabaseDb';
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import SinkingShaftToggle from '@/components/weaving/SinkingShaftToggle';
import CountermarchToggle from '@/components/weaving/CountermarchToggle';
import MultiTreadleToggle from '@/components/weaving/MultiTreadleToggle';
import { FileUp } from 'lucide-react';
import { MAX_DRAFT_SIZE } from '@/lib/tartanSett';

const clamp = (v, min, max) => Math.min(max, Math.max(min, parseInt(v, 10) || min));

const DEFAULT_FIELDS = {
  shafts: 4,
  treadles: 4,
  sinkingShaft: false,
  countermarch: false,
  multipleTreadles: false,
  warpEnds: 24,
  weftPicks: 24,
};

export default function NewDraftModal({ open, onOpenChange, onCreate, onOpenFile, demoMode = false }) {
  const [fields, setFields] = useState(DEFAULT_FIELDS);
  const [step, setStep] = useState(1);
  const [loomId, setLoomId] = useState('none');
  const fileRef = useRef(null);

  const { data: looms = [] } = useQuery({
    queryKey: ['loom-settings'],
    queryFn: () => loomSettingsApi.list(),
    enabled: open && !demoMode,
  });

  // Start every new draft from a clean loom and size
  useEffect(() => {
    if (open) {
      setFields(DEFAULT_FIELDS);
      setStep(1);
      setLoomId('none');
    }
  }, [open]);

  const set = (key) => (e) => setFields((f) => ({ ...f, [key]: e.target.value }));

  const handleLoomPick = (id) => {
    setLoomId(id);
    const loom = looms.find((l) => l.id === id);
    if (!loom) return;
    setFields((f) => ({
      ...f,
      shafts: loom.shafts || 4,
      treadles: loom.treadles || 6,
      sinkingShaft: !!loom.sinking_shaft,
      countermarch: !!loom.countermarch,
      multipleTreadles: !!loom.multiple_treadles && !loom.countermarch,
    }));
  };

  // A countermarch loom presses one peddle per pick, so the two modes never share a loom
  const toggleCountermarch = () =>
    setFields((f) => ({ ...f, countermarch: !f.countermarch, multipleTreadles: false }));

  const handleCreate = () => {
    onCreate({
      shafts: clamp(fields.shafts, 1, 16),
      treadles: clamp(fields.treadles, 1, 18),
      warpEnds: clamp(fields.warpEnds, 1, MAX_DRAFT_SIZE),
      weftPicks: clamp(fields.weftPicks, 1, MAX_DRAFT_SIZE),
      sinkingShaft: fields.sinkingShaft,
      countermarch: fields.countermarch,
      multipleTreadles: fields.multipleTreadles && !fields.countermarch,
    });
    onOpenChange(false);
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    onOpenFile(file);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-primary text-xl">✨ New Draft</DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-1.5">
          {[1, 2].map((n) => (
            <span
              key={n}
              className={`h-1.5 rounded-full transition-all ${
                step === n ? 'w-6 bg-primary' : 'w-3 bg-border'
              }`}
            />
          ))}
        </div>

        {step === 1 ? (
          <>
            <p className="text-sm text-muted-foreground -mt-1">
              First, tell me about your loom. You can change any of this later.
            </p>

            {looms.length > 0 && (
              <div className="space-y-1.5">
                <Label className="font-body text-xs font-medium">Saved loom</Label>
                <Select value={loomId} onValueChange={handleLoomPick}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="Set up by hand" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Set up by hand</SelectItem>
                    {looms.map((loom) => (
                      <SelectItem key={loom.id} value={loom.id}>
                        {loom.name || 'My loom'} · {loom.shafts || 4} shafts
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="new-shafts" className="font-body text-xs font-medium">Shafts</Label>
                <Input id="new-shafts" type="number" min={1} max={16} value={fields.shafts}
                  onChange={set('shafts')} className="rounded-xl tabular-nums" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-treadles" className="font-body text-xs font-medium">Treadles</Label>
                <Input id="new-treadles" type="number" min={1} max={18} value={fields.treadles}
                  onChange={set('treadles')} className="rounded-xl tabular-nums" />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <SinkingShaftToggle
                checked={fields.sinkingShaft}
                onChange={() => setFields((f) => ({ ...f, sinkingShaft: !f.sinkingShaft }))}
              />
              <CountermarchToggle checked={fields.countermarch} onChange={toggleCountermarch} />
              <MultiTreadleToggle
                checked={fields.multipleTreadles}
                disabled={fields.countermarch}
                onChange={() => setFields((f) => ({ ...f, multipleTreadles: !f.multipleTreadles }))}
              />
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <Button className="rounded-full w-full" onClick={() => setStep(2)}>
                Next: draft size →
              </Button>
              {!demoMode && onOpenFile && (
                <>
                  <input ref={fileRef} type="file" accept=".wif" className="hidden" onChange={handleFile} />
                  <Button
                    variant="outline"
                    className="rounded-full w-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
                    onClick={() => fileRef.current?.click()}
                  >
                    <FileUp className="w-3.5 h-3.5" /> Open from .WIF file
                  </Button>
                </>
              )}
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground -mt-1">
              How big should your draft be? You can change any of this later.
            </p>

            <p className="rounded-xl bg-accent px-3 py-2 text-[11px] font-body font-medium tabular-nums text-accent-foreground">
              {clamp(fields.shafts, 1, 16)} shafts · {clamp(fields.treadles, 1, 18)} treadles
              {fields.sinkingShaft ? ' · Sinking Shaft Loom' : ''}
              {fields.countermarch ? ' · Countermarch Loom' : ''}
              {fields.multipleTreadles && !fields.countermarch ? ' · Multiple treadle peddles' : ''}
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="new-warp" className="font-body text-xs font-medium">Warp ends</Label>
                <Input id="new-warp" type="number" min={1} max={MAX_DRAFT_SIZE} value={fields.warpEnds}
                  onChange={set('warpEnds')} className="rounded-xl tabular-nums" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-weft" className="font-body text-xs font-medium">Weft picks</Label>
                <Input id="new-weft" type="number" min={1} max={MAX_DRAFT_SIZE} value={fields.weftPicks}
                  onChange={set('weftPicks')} className="rounded-xl tabular-nums" />
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <Button className="rounded-full w-full" onClick={handleCreate}>
                Start Draft ✨
              </Button>
              <Button variant="ghost" className="rounded-full w-full" onClick={() => setStep(1)}>
                ← Back to loom
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
