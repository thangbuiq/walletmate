"use client";

import { cn } from "@/lib/utils";

/** A labelled row with a small set of mutually exclusive choices. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: React.ReactNode }>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 py-2">
      <span className="font-sans text-[1rem] text-foreground">{label}</span>
      <div
        role="radiogroup"
        aria-label={label}
        data-segmented
        className="grid shrink-0 grid-flow-col gap-0.5 rounded-[3px] border border-border p-0.5"
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex min-h-10 min-w-11 cursor-pointer touch-manipulation items-center justify-center gap-1 rounded-[2px] px-3 font-mono text-[0.75rem] uppercase transition-colors",
              value === option.value
                ? "bg-primary/15 text-primary"
                : "text-muted hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
