"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Check, ChevronDown } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import {
  applyPalette,
  PALETTE_STORAGE_KEY,
  PALETTES,
  type PaletteId,
} from "@/lib/palette";
import { createStoredChoice } from "@/lib/stored-choice";
import { cn } from "@/lib/utils";

const noopSubscribe = () => () => {};

const usePalette = createStoredChoice<PaletteId>(
  PALETTE_STORAGE_KEY,
  PALETTES.map((p) => p.id),
  "classic",
);

/**
 * Theme picker. Each swatch is a tiny screen drawn in that theme's colors for
 * the current light/dark mode: background, a card with text and an accent
 * button, and a row of its chart colors. The compact one (desktop sidebar)
 * stays folded behind the current theme's name until asked for.
 */
export function PalettePicker({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const { resolvedTheme } = useTheme();
  // next-themes only knows the theme after mount.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const mode = mounted && resolvedTheme === "light" ? "light" : "dark";
  const [palette, setPalette] = usePalette();
  const [open, setOpen] = useState(false);
  const gridId = useId();
  const current = PALETTES.find((p) => p.id === palette) ?? PALETTES[0];

  const choose = (id: PaletteId) => {
    setPalette(id);
    applyPalette(id);
    setOpen(false);
  };

  const grid = (
    <div
      id={gridId}
      role="radiogroup"
      aria-label={t("colorTheme")}
      className={cn("grid gap-2", compact ? "grid-cols-2" : "grid-cols-3")}
    >
      {PALETTES.map((p) => {
        const v = p[mode];
        const active = palette === p.id;
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${p.name} ${v.name}`}
            onClick={() => choose(p.id)}
            className={cn(
              "relative flex min-h-11 cursor-pointer touch-manipulation flex-col gap-1.5 rounded-[4px] border p-1.5 text-left transition-colors",
              active
                ? "border-primary ring-2 ring-primary/30"
                : "border-border hover:border-muted",
            )}
          >
            {/* Mini preview in the theme's own colors */}
            <span
              aria-hidden="true"
              className="flex h-12 w-full flex-col justify-between overflow-hidden rounded-[3px] p-1.5"
              style={{ backgroundColor: v.bg, border: `1px solid ${v.border}` }}
            >
              <span
                className="flex items-center gap-1 rounded-[2px] px-1 py-0.5"
                style={{ backgroundColor: v.card }}
              >
                <span
                  className="h-1 flex-1 rounded-full"
                  style={{ backgroundColor: v.fg, opacity: 0.8 }}
                />
                <span
                  className="h-2 w-3 rounded-[2px]"
                  style={{ backgroundColor: v.primary }}
                />
              </span>
              <span className="flex gap-[3px]">
                {v.charts.slice(0, 5).map((c) => (
                  <span
                    key={c}
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </span>
            </span>
            <span className="min-w-0 px-0.5">
              <span
                className={cn(
                  "block truncate font-sans font-medium leading-tight text-foreground",
                  compact ? "text-[0.7rem]" : "text-[0.8125rem]",
                )}
              >
                {p.name}
              </span>
              <span className="block truncate font-sans text-[0.6875rem] leading-tight text-muted">
                {v.name}
              </span>
            </span>
            {/* Invites a try: a breathing signal border until chosen */}
            {p.id === "nothing" && !active && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-px rounded-[inherit] border border-[#d71921] motion-safe:animate-pulse"
              />
            )}
            {active && (
              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="h-3 w-3" aria-hidden="true" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  if (!compact) return grid;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={open ? gridId : undefined}
        aria-label={`${t("colorTheme")}: ${current.name}`}
        className="flex min-h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-[3px] border border-border px-3 font-sans text-[0.8rem] text-foreground"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: current[mode].primary }}
          />
          <span className="truncate">{current.name}</span>
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 transition-transform",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>
      {open && grid}
    </div>
  );
}
