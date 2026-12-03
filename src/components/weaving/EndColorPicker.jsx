import React from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { PRESET_COLORS } from '@/lib/colorPresets';
import { solidHex } from '@/lib/yarnEffects';

export default function EndColorPicker({ color, onChange, children }) {
  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-52 p-2" align="center">
        <div className="grid grid-cols-6 gap-1">
          {PRESET_COLORS.map((c) => (
            <button
              type="button"
              key={c}
              className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${color === c ? 'border-primary ring-2 ring-primary/30' : 'border-transparent'}`}
              style={{ background: c }}
              onClick={() => onChange(c)}
            />
          ))}
        </div>
        <Input
          type="color"
          value={solidHex(color, '#2d1f3d')}
          onChange={(e) => onChange(e.target.value)}
          className="mt-2 w-full h-8 p-0 border-none cursor-pointer rounded-lg"
        />
      </PopoverContent>
    </Popover>
  );
}
