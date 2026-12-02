import React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Waves } from 'lucide-react';

export default function DrawMenu({ onStraightThreading, onPointThreading, onStraightTreadling, onPointTreadling }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10">
          <Waves className="w-3.5 h-3.5" /> Quick Draw
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48">
        <DropdownMenuLabel>Threading</DropdownMenuLabel>
        <DropdownMenuItem onClick={onStraightThreading}>Straight draw</DropdownMenuItem>
        <DropdownMenuItem onClick={onPointThreading}>Point draw</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Treadling</DropdownMenuLabel>
        <DropdownMenuItem onClick={onStraightTreadling}>Straight draw</DropdownMenuItem>
        <DropdownMenuItem onClick={onPointTreadling}>Point draw</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
