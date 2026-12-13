"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Check, ChevronRight } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
 * is a button that floats the swatches beside it, so the sidebar never moves.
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
  const current = PALETTES.find((p) => p.id === palette) ?? PALETTES[0];

  const choose = (id: PaletteId) => {
    setPalette(id);
    applyPalette(id);
  };

  const grid = (
    <div
      role="radiogroup"
      aria-label={t("colorTheme")}
      className="grid grid-cols-3 gap-2"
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
              "relative flex min-h-11 cursor-pointer touch-manipulation flex-col gap-1.5 rounded-[8px] border bg-card p-1.5 text-left transition-colors",
              active
                ? "border-primary ring-2 ring-primary/30"
                : "border-border hover:border-muted",
            )}
          >
            {/* Mini preview in the theme's own colors */}
            <span
              aria-hidden="true"
              className="flex h-12 w-full flex-col justify-between overflow-hidden rounded-[5px] p-1.5"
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
                  "block truncate font-sans text-[0.8125rem] font-medium leading-tight text-foreground",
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
    <Popover>
      <PopoverTrigger
        aria-label={`${t("colorTheme")}: ${current.name}`}
        className="group flex min-h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-[3px] border border-border px-3 font-sans text-[0.8rem] text-foreground transition-colors hover:border-muted data-[state=open]:border-primary"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: current[mode].primary }}
          />
          <span className="truncate">{current.name}</span>
        </span>
        <ChevronRight
          className="h-4 w-4 shrink-0 transition-transform duration-300 group-data-[state=open]:translate-x-0.5"
          aria-hidden="true"
        />
      </PopoverTrigger>
      {/* Stays open while choosing, to try one theme after another */}
      <PopoverContent
        side="right"
        align="end"
        sideOffset={20}
        collisionPadding={12}
        className="w-[360px] p-3"
      >
        {grid}
      </PopoverContent>
    </Popover>
  );
}
