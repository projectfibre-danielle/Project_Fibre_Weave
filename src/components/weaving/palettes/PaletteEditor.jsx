import React, { useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { GripVertical, Plus, Trash2, Check, X } from 'lucide-react';
import { solidHex } from '@/lib/yarnEffects';

export default function PaletteEditor({ initial, onSave, onCancel, saving }) {
  const [name, setName] = useState(initial.name || '');
  const [colors, setColors] = useState(
    initial.colors?.length ? initial.colors.map((c) => solidHex(c, '#2d1f3d')) : ['#2d1f3d']
  );

  const setColor = (index, value) =>
    setColors((prev) => prev.map((c, i) => (i === index ? value : c)));
  const removeColor = (index) => setColors((prev) => prev.filter((_, i) => i !== index));
  const addColor = () =>
    setColors((prev) => [...prev, prev[prev.length - 1] || '#2d1f3d']);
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
        className="rounded-full text-sm"
      />

      <div className="max-h-56 overflow-y-auto pr-1 space-y-1">
        <DragDropContext onDragEnd={({ source, destination }) => {
          if (destination) reorder(source.index, destination.index);
        }}>
          <Droppable droppableId="palette-colors">
            {(droppable) => (
              <div ref={droppable.innerRef} {...droppable.droppableProps}>
                {colors.map((color, index) => (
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
                        <Input
                          type="color"
                          value={color}
                          onChange={(e) => setColor(index, e.target.value)}
                          className="w-8 h-8 p-0 border-none cursor-pointer rounded-full shrink-0"
                        />
                        <span className="text-xs font-mono flex-1 truncate">{color}</span>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 shrink-0"
                          onClick={() => removeColor(index)}
                          disabled={colors.length === 1}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-destructive" />
                        </Button>
                      </div>
                    )}
                  </Draggable>
                ))}
                {droppable.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </div>

      <Button
        variant="outline"
        size="sm"
        onClick={addColor}
        className="rounded-full gap-1 w-full border-primary/30 text-primary hover:bg-primary/10"
      >
        <Plus className="w-3.5 h-3.5" /> Add color
      </Button>

      <div className="flex gap-2">
        <Button
          size="sm"
          className="rounded-full gap-1 flex-1"
          disabled={!name.trim() || !colors.length || saving}
          onClick={() => onSave({ name: name.trim(), colors })}
        >
          <Check className="w-3.5 h-3.5" /> {saving ? 'Saving…' : 'Save palette'}
        </Button>
        <Button size="sm" variant="outline" className="rounded-full gap-1" onClick={onCancel}>
          <X className="w-3.5 h-3.5" /> Cancel
        </Button>
      </div>
    </div>
  );
}
