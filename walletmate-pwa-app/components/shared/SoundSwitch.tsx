"use client";

import { useId } from "react";
import { useI18n } from "@/lib/i18n";
import { playSound, useSoundEnabled } from "@/lib/sound";
import { cn } from "@/lib/utils";

/** Settings row for the sound effects. The whole row is tappable. */
export function SoundSwitch({ className }: { className?: string }) {
  const { t } = useI18n();
  const [enabled, setEnabled] = useSoundEnabled();
  const hintId = useId();

  return (
    <div className={className}>
      <label className="group flex min-h-11 cursor-pointer touch-manipulation items-center justify-between gap-4 py-1">
        <span className="font-sans text-[1rem] leading-snug text-foreground">
          {t("soundEffects")}
        </span>
        <input
          type="checkbox"
          role="switch"
          aria-describedby={hintId}
          checked={enabled}
          onChange={(event) => {
            const next = event.target.checked;
            setEnabled(next);
            // Let the user hear what they just turned on. The saved value is
            // already written, so this plays only when switching on.
            if (next) playSound("tap");
          }}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            "relative h-7 w-12 shrink-0 rounded-[3px] border p-0.5 transition-colors duration-200 motion-reduce:transition-none",
            "peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary",
            enabled
              ? "border-primary/60 bg-primary/15"
              : "border-border bg-background",
          )}
        >
          <span
            className={cn(
              "absolute top-[3px] h-5 w-5 rounded-[2px] transition-[left,background-color] duration-200 motion-reduce:transition-none",
              enabled ? "left-[23px] bg-primary" : "left-[3px] bg-muted",
            )}
          />
        </span>
      </label>
      <p
        id={hintId}
        className="mt-1 font-sans text-[0.8125rem] leading-5 text-muted"
      >
        {t("soundEffectsHint")}
      </p>
    </div>
  );
}
