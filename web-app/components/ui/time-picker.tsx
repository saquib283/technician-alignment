import React from 'react';
import { cn } from '@/lib/utils';
import { Clock } from 'lucide-react';

interface TimePickerProps {
  value: string; // HH:mm format
  onChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
}

export function TimePicker({ value, onChange, className, disabled }: TimePickerProps) {
  return (
    <div className={cn("relative flex items-center w-full", className)}>
      <input
        type="time"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={cn(
          "flex h-9 w-full rounded-md border border-slate-300 bg-white px-3 py-2 ps-9 text-sm text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-500 focus-visible:border-brand-500 disabled:cursor-not-allowed disabled:opacity-50 hover:border-slate-400 min-w-0",
          className
        )}
      />
      <Clock className="absolute start-3 h-4 w-4 text-slate-400 pointer-events-none" />
    </div>
  );
}
