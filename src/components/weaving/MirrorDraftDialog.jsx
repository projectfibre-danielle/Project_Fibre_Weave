import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FlipHorizontal2 } from 'lucide-react';

const DEFAULT_SELECTION = {
  warpColors: true,
  threading: true,
  weftColors: true,
  treadling: true,
};

const MIRROR_OPTIONS = [
  {
    key: 'warpColors',
    label: 'Warp Colors',
    description: 'Reverses the warp color sequence horizontally across warp ends.',
  },
  {
    key: 'threading',
    label: 'Threading',
    description: 'Reverses the threading sequence horizontally without changing warp colors.',
  },
  {
    key: 'weftColors',
    label: 'Weft Colors',
    description: 'Reverses the weft color sequence vertically across weft picks.',
  },
  {
    key: 'treadling',
    label: 'Treadling',
    description: 'Reverses the treadling sequence vertically without changing weft colors.',
  },
];

export default function MirrorDraftDialog({ open, onOpenChange, onApply }) {
  const [selected, setSelected] = useState(DEFAULT_SELECTION);

  useEffect(() => {
    if (open) {
      setSelected(DEFAULT_SELECTION);
    }
  }, [open]);

  const anySelected = Object.values(selected).some(Boolean);
  const allSelected = Object.values(selected).every(Boolean);

  const toggleOption = (key) => {
    setSelected((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSelectAll = () => {
    setSelected({
      warpColors: true,
      threading: true,
      weftColors: true,
      treadling: true,
    });
  };

  const handleClear = () => {
    setSelected({
      warpColors: false,
      threading: false,
      weftColors: false,
      treadling: false,
    });
  };

  const handleApply = () => {
    if (!anySelected) return;
    onApply(selected);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-foreground flex items-center gap-2">
            <FlipHorizontal2 className="w-4 h-4 text-primary" />
            Mirror / Flip Draft
          </DialogTitle>
          <DialogDescription className="font-body text-sm text-muted-foreground pt-1">
            Choose which parts of the draft to reverse in place. Shaft assignments, tie-ups, and countermarch mappings stay intact.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-body text-muted-foreground">
            Select axes to mirror
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSelectAll}
              disabled={allSelected}
              className="h-7 rounded-full px-2.5 text-xs text-primary hover:bg-primary/10"
            >
              Select All
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClear}
              disabled={!anySelected}
              className="h-7 rounded-full px-2.5 text-xs text-muted-foreground hover:bg-muted"
            >
              Clear
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          {MIRROR_OPTIONS.map((opt) => {
            const checked = Boolean(selected[opt.key]);
            return (
              <label
                key={opt.key}
                className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${
                  checked
                    ? 'border-primary/40 bg-primary/5'
                    : 'border-border bg-card hover:bg-muted/40'
                }`}
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={() => toggleOption(opt.key)}
                  aria-label={opt.label}
                  className="mt-0.5"
                />
                <div className="min-w-0">
                  <div className="text-sm font-body font-medium text-foreground">
                    {opt.label}
                  </div>
                  <p className="text-xs font-body text-muted-foreground leading-snug mt-0.5">
                    {opt.description}
                  </p>
                </div>
              </label>
            );
          })}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-full"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleApply}
            disabled={!anySelected}
            className="rounded-full gap-1.5"
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" /> Apply Mirror
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
