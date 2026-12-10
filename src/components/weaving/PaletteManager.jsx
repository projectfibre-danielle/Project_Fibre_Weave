import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Palette, Trash2, Check, Pencil, Plus, Save, Sparkles } from 'lucide-react';
import { colorPalettesApi, syncStashPalette, yarnStashApi } from '@/lib/supabaseDb';
import { useAuth } from '@/lib/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PRESET_COLORS } from '@/lib/colorPresets';
import PaletteEditor from '@/components/weaving/palettes/PaletteEditor';
import HelpDialog from '@/components/weaving/HelpDialog';

function SwatchStrip({ colors, size = 'w-5 h-5', emptyMessage = 'Empty palette — edit to add your first color.' }) {
  if (!colors?.length) {
    return (
      <p className="font-body text-[11px] italic text-muted-foreground">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="flex gap-0.5 flex-wrap">
      {colors.map((c, i) => (
        <div key={i} className={`${size} rounded-full border border-border/60 shadow-sm`} style={{ background: c }} />
      ))}
    </div>
  );
}

function UseToggleButton({ active, disabled = false, onClick, label = 'palette' }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={active ? `${label} in use` : `Use ${label}`}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 font-body text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
        active
          ? 'border-primary bg-primary text-primary-foreground shadow-sm'
          : 'border-[#2d1f3d] bg-[#2d1f3d] text-[#f8e6ee] hover:bg-[#3d2b54]'
      }`}
    >
      {active && <Check className="h-3 w-3 shrink-0" />}
      <span>{active ? 'In use' : 'Use'}</span>
    </button>
  );
}

export default function PaletteManager({ currentPalette, activePaletteKey = '__default__', onSelectPalette }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const lastSyncedRef = useRef('');
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoadingAuth, authChecked } = useAuth();
  const canLoad = authChecked && !isLoadingAuth && isAuthenticated && Boolean(user?.id);

  const { data: palettes = [] } = useQuery({
    queryKey: ['palettes', user?.id],
    queryFn: () => colorPalettesApi.list(),
    enabled: canLoad,
  });

  const { data: stash = [], isLoading: stashLoading } = useQuery({
    queryKey: ['yarn-stash', user?.id],
    queryFn: () => yarnStashApi.list(),
    enabled: canLoad,
  });

  useEffect(() => {
    if (!canLoad || stashLoading) return;
    const signature = `${user.id}:${stash.map((item) => item.color_hex || '').join('|')}`;
    if (lastSyncedRef.current === signature) return;
    lastSyncedRef.current = signature;

    let cancelled = false;
    syncStashPalette(stash)
      .then(({ changed }) => {
        if (!cancelled && changed) {
          queryClient.invalidateQueries({ queryKey: ['palettes', user?.id] });
        }
      })
      .catch(() => {
        lastSyncedRef.current = '';
      });

    return () => {
      cancelled = true;
    };
  }, [canLoad, stashLoading, stash, user?.id, queryClient]);

  const saveMutation = useMutation({
    mutationFn: (data) =>
      editing?.id
        ? colorPalettesApi.update(editing.id, data)
        : colorPalettesApi.create(data),
    onSuccess: (saved, variables) => {
      queryClient.invalidateQueries({ queryKey: ['palettes', user?.id] });
      onSelectPalette(variables.colors, variables.name, saved?.id || null);
      setEditing(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => colorPalettesApi.delete(id),
    onSuccess: (_res, deletedId) => {
      queryClient.invalidateQueries({ queryKey: ['palettes', user?.id] });
      if (activePaletteKey === deletedId) {
        onSelectPalette(PRESET_COLORS, 'Default colors', '__default__');
      }
    },
  });

  const handleSave = (data) => saveMutation.mutate(data);
  const isDefaultActive = !activePaletteKey || activePaletteKey === '__default__' || activePaletteKey === 'Default colors';

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 whitespace-nowrap shrink-0 rounded-full border-primary/30 text-primary hover:bg-primary/10">
          <Palette className="w-3.5 h-3.5" />
          Palettes
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader className="flex flex-row items-center justify-between gap-2 pr-6">
          <DialogTitle className="font-heading text-primary flex items-center gap-2">
            <Palette className="w-5 h-5" /> Color Palettes
          </DialogTitle>
          <HelpDialog defaultTab="colors" label="Color help" />
        </DialogHeader>

        {editing ? (
          <PaletteEditor
            key={editing.id || 'new'}
            initial={editing}
            saving={saveMutation.isPending}
            onSave={handleSave}
            onCancel={() => setEditing(null)}
          />
        ) : (
          <div className="space-y-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditing({ name: '', colors: [] })}
              className="rounded-full gap-1.5 w-full border-primary/30 text-primary hover:bg-primary/10"
            >
              <Plus className="w-3.5 h-3.5" /> New Palette
            </Button>
            {/* Built-in original colors */}
            <div className="p-2 rounded-xl border border-border bg-muted/30 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-body font-semibold text-muted-foreground">Default colors</p>
                <div className="flex items-center gap-1">
                  <UseToggleButton
                    active={isDefaultActive}
                    label="Default colors"
                    onClick={() => onSelectPalette(PRESET_COLORS, 'Default colors', '__default__')}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 rounded-full gap-1 px-2 text-xs"
                    onClick={() => setEditing({ name: '', colors: [...PRESET_COLORS] })}
                  >
                    <Pencil className="w-3 h-3" /> Edit
                  </Button>
                </div>
              </div>
              <SwatchStrip colors={PRESET_COLORS} />
            </div>

            {/* Colors used in this draft */}
            {currentPalette?.length > 0 && (
              <div className="p-2 rounded-xl border border-border bg-muted/30 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-body font-semibold text-muted-foreground">Colors in this draft</p>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 rounded-full gap-1 px-2 text-xs"
                    onClick={() => setEditing({ name: '', colors: currentPalette })}
                  >
                    <Save className="w-3 h-3" /> Save as palette
                  </Button>
                </div>
                <SwatchStrip colors={currentPalette} />
              </div>
            )}

            {/* Saved palettes (includes automatic "stash" palette synced from Yarn Stash) */}
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {palettes.length === 0 && (
                <p className="text-sm font-body text-muted-foreground text-center py-4">No saved palettes yet</p>
              )}
              {palettes.map((p) => {
                const isStash = String(p.name || '').trim().toLowerCase() === 'stash';
                const hasColors = Array.isArray(p.colors) && p.colors.length > 0;
                const isActive = activePaletteKey === p.id || activePaletteKey === p.name;
                return (
                  <div key={p.id} className="flex items-center gap-2 p-2 rounded-xl bg-muted/50 hover:bg-muted transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        <p className="text-xs font-body font-medium truncate">{p.name}</p>
                        {isStash && (
                          <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-body font-medium text-primary shrink-0">
                            Yarn stash
                          </span>
                        )}
                      </div>
                      <SwatchStrip
                        colors={p.colors || []}
                        emptyMessage={
                          isStash
                            ? 'No colors yet — add yarns in Yarn Stash to fill this palette.'
                            : 'Empty palette — edit to add your first color.'
                        }
                      />
                    </div>
                    <UseToggleButton
                      active={isActive}
                      disabled={isStash && !hasColors}
                      label={p.name || 'palette'}
                      onClick={() => onSelectPalette(Array.isArray(p.colors) ? p.colors : [], p.name, p.id)}
                    />
                    {!isStash && (
                      <>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 shrink-0"
                          title="Edit palette"
                          aria-label={`Edit ${p.name || 'palette'}`}
                          onClick={() => setEditing({ id: p.id, name: p.name || '', colors: p.colors || [] })}
                        >
                          <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 shrink-0"
                          title="Delete palette"
                          aria-label={`Delete ${p.name || 'palette'}`}
                          onClick={() => deleteMutation.mutate(p.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-destructive" />
                        </Button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] font-body text-muted-foreground italic flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-primary shrink-0" />
              Your &ldquo;stash&rdquo; palette updates automatically from Yarn Stash, including ombré and marled yarns.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
