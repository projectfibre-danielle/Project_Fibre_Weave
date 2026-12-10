import React, { useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { GripVertical, Plus, Trash2, Check, X } from 'lucide-react';
import { marledColor, ombreColor, parseYarnEffect } from '@/lib/yarnEffects';

export default function PaletteEditor({ initial, onSave, onCancel, saving }) {
  const [name, setName] = useState(initial?.name || '');
  const [colors, setColors] = useState(
    Array.isArray(initial?.colors) ? [...initial.colors] : []
  );

  const setColor = (index, value) =>
    setColors((prev) => prev.map((c, i) => (i === index ? value : c)));
  const removeColor = (index) => setColors((prev) => prev.filter((_, i) => i !== index));
  const addColor = () =>
    setColors((prev) => [...prev, '#2d1f3d']);
  const reorder = (from, to) =>
    setColors((prev) => {
      if (to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });

  return (
    <div className="space-y-3">
      <Input
        placeholder="Palette name..."
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="rounded-full text-sm font-body"
      />

      {colors.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6 text-center space-y-2.5">
          <p className="text-xs font-body text-muted-foreground">
            This palette has no colors yet. Add your first color to build it from scratch.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addColor}
            className="rounded-full gap-1 border-primary/30 text-primary hover:bg-primary/10"
          >
            <Plus className="w-3.5 h-3.5" /> Add first color
          </Button>
        </div>
      ) : (
        <div className="max-h-56 overflow-y-auto pr-1 space-y-1">
          <DragDropContext onDragEnd={({ source, destination }) => {
            if (destination) reorder(source.index, destination.index);
          }}>
            <Droppable droppableId="palette-colors">
              {(droppable) => (
                <div ref={droppable.innerRef} {...droppable.droppableProps}>
                  {colors.map((color, index) => {
                    const effect = parseYarnEffect(color);
                    const isEffect = effect.mode !== 'solid';
                    return (
                      <Draggable key={`${index}-${color}`} draggableId={`${index}-${color}`} index={index}>
                        {(draggable, snapshot) => (
                          <div
                            ref={draggable.innerRef}
                            {...draggable.draggableProps}
                            className={`flex items-center gap-2 p-1.5 rounded-xl bg-muted/50 ${
                              snapshot.isDragging ? 'shadow-md ring-1 ring-primary/40' : ''
                            }`}
                          >
                            <span
                              {...draggable.dragHandleProps}
                              className="text-muted-foreground cursor-grab active:cursor-grabbing p-0.5 touch-none"
                            >
                              <GripVertical className="w-4 h-4" />
                            </span>

                            {isEffect ? (
                              <>
                                <span
                                  className="w-8 h-8 rounded-full border border-border shrink-0"
                                  style={{ background: color }}
                                />
                                <div className="flex items-center gap-1 flex-1 min-w-0">
                                  <span className="text-[11px] font-body font-medium capitalize text-muted-foreground">
                                    {effect.mode}
                                  </span>
                                  <Input
                                    type="color"
                                    value={effect.colorA}
                                    onChange={(e) => setColor(
                                      index,
                                      effect.mode === 'ombre'
                                        ? ombreColor(e.target.value, effect.colorB)
                                        : marledColor(e.target.value, effect.colorB)
                                    )}
                                    className="w-6 h-6 p-0 border-none cursor-pointer rounded-md shrink-0"
                                  />
                                  <Input
                                    type="color"
                                    value={effect.colorB}
                                    onChange={(e) => setColor(
                                      index,
                                      effect.mode === 'ombre'
                                        ? ombreColor(effect.colorA, e.target.value)
                                        : marledColor(effect.colorA, e.target.value)
                                    )}
                                    className="w-6 h-6 p-0 border-none cursor-pointer rounded-md shrink-0"
                                  />
                                </div>
                              </>
                            ) : (
                              <>
                                <Input
                                  type="color"
                                  value={effect.colorA}
                                  onChange={(e) => setColor(index, e.target.value)}
                                  className="w-8 h-8 p-0 border-none cursor-pointer rounded-full shrink-0"
                                />
                                <span className="text-xs font-mono flex-1 truncate">{color}</span>
                              </>
                            )}

                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label={`Remove color ${index + 1}`}
                              title="Remove color"
                              className="h-7 w-7 shrink-0"
                              onClick={() => removeColor(index)}
                            >
                              <Trash2 className="w-3.5 h-3.5 text-destructive" />
                            </Button>
                          </div>
                        )}
                      </Draggable>
                    );
                  })}
                  {droppable.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        </div>
      )}

      {colors.length > 0 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addColor}
          className="rounded-full gap-1 w-full border-primary/30 text-primary hover:bg-primary/10"
        >
          <Plus className="w-3.5 h-3.5" /> Add color
        </Button>
      )}

      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          className="rounded-full gap-1 flex-1"
          disabled={!name.trim() || saving}
          onClick={() => onSave({ name: name.trim(), colors })}
        >
          <Check className="w-3.5 h-3.5" /> {saving ? 'Saving…' : 'Save palette'}
        </Button>
        <Button type="button" size="sm" variant="outline" className="rounded-full gap-1" onClick={onCancel}>
          <X className="w-3.5 h-3.5" /> Cancel
        </Button>
      </div>
    </div>
  );
}
