import React from 'react';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2 } from 'lucide-react';
import { parseYarnEffect } from '@/lib/yarnEffects';

const amount = (value, unit) => (value ? `${Math.round(value).toLocaleString()} ${unit}` : null);

// One color of one yarn in the stash, with what is left of it.
export default function StashCard({ item, onEdit, onDelete }) {
  const amounts = [amount(item.grams, 'g'), amount(item.yards, 'yd')].filter(Boolean);
  const spec = [item.construction, item.fiber].filter(Boolean).join(' ');
  const effect = parseYarnEffect(item.color_hex);
  const effectLabel = effect.mode === 'ombre' ? 'Ombré' : effect.mode === 'marled' ? 'Marled' : null;

  return (
    <div className="manila-folder-compact rounded-2xl border border-border bg-card p-3 shadow-sm">
      <div className="flex items-start gap-2">
        <span
          className="mt-0.5 h-6 w-6 shrink-0 rounded-md border border-border"
          style={{ background: item.color_hex || '#e8b4c8' }}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-base text-foreground">{item.name}</p>
          <p className="truncate font-body text-xs text-muted-foreground">
            {[item.color_name, effectLabel, spec, item.wpi ? `${item.wpi} WPI` : null].filter(Boolean).join(' · ') || 'No details yet'}
          </p>
        </div>
      </div>

      <p className="mt-2 font-body text-sm font-semibold tabular-nums text-foreground">
        {amounts.length ? amounts.join(' · ') : 'No amount recorded'}
      </p>

      {item.notes ? (
        <p className="mt-1 font-body text-[11px] text-muted-foreground">{item.notes}</p>
      ) : null}

      <div className="mt-2 flex items-center gap-1">
        <Button variant="ghost" size="sm" onClick={onEdit} className="h-7 rounded-full gap-1 px-2 text-xs text-muted-foreground">
          <Pencil className="h-3 w-3" /> Edit
        </Button>
        <Button variant="ghost" size="sm" onClick={onDelete} className="h-7 rounded-full gap-1 px-2 text-xs text-destructive hover:bg-destructive/10">
          <Trash2 className="h-3 w-3" /> Delete
        </Button>
      </div>
    </div>
  );
}
