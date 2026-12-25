import React from 'react';
import { Button } from '@/Components/ui/button';

interface ModeSwitchProps<T> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Two ways to play the same game, side by side in the menu. Choosing the other one starts a new match. */
export default function ModeSwitch<T extends string | boolean>({ options, value, onChange }: ModeSwitchProps<T>): React.ReactElement {
  return (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="طريقة اللعب">
      {options.map((option) => (
        <Button
          key={String(option.value)}
          variant={option.value === value ? 'default' : 'outline'}
          aria-pressed={option.value === value}
          onClick={() => option.value !== value && onChange(option.value)}
          className="h-12 rounded-full text-base font-bold"
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}
