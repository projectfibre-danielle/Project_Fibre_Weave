import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Repeat } from 'lucide-react';

export default function RepeatDialog({ open, onOpenChange, range, onApply }) {
  const [count, setCount] = useState('2');

  useEffect(() => {
    if (open) setCount('2');
  }, [open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onApply(parseInt(count, 10));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xs rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-primary flex items-center gap-2">
            <Repeat className="w-4 h-4" /> Mark Repeat
          </DialogTitle>
          <DialogDescription>
            {range
              ? `${range.label} ${range.start + 1}–${range.end + 1}`
              : 'Choose how many times this section repeats.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="repeat-count" className="text-xs">Repeat count</Label>
            <Input
              id="repeat-count"
              type="number"
              min={2}
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="rounded-xl"
              autoFocus
            />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="rounded-full">
              Cancel
            </Button>
            <Button type="submit" className="rounded-full">
              Apply
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
