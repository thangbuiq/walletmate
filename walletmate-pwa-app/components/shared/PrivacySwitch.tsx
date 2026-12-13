"use client";

import { useId } from "react";
import { useHideIncomeDefault } from "@/components/shared/IncomeVisibility";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Settings row for "Hide income by default". The whole row is tappable. */
export function PrivacySwitch({ className }: { className?: string }) {
  const { t } = useI18n();
  const [hide, setHide] = useHideIncomeDefault();
  const hintId = useId();

  return (
    <div className={className}>
      <label className="group flex min-h-11 cursor-pointer touch-manipulation items-center justify-between gap-4 py-1">
        <span className="font-sans text-[1rem] leading-snug text-foreground">
          {t("hideIncomeDefault")}
        </span>
        <input
          type="checkbox"
          role="switch"
          aria-describedby={hintId}
          checked={hide}
          onChange={(event) => setHide(event.target.checked)}
          className="peer sr-only"
        />
        {/* Square switch in the app's own style (3px corners, mono accent),
            not the iOS pill: it sits next to segmented controls. */}
        <span
          aria-hidden="true"
          className={cn(
            "relative h-7 w-12 shrink-0 rounded-[3px] border p-0.5 transition-colors duration-200 motion-reduce:transition-none",
            "peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary",
            hide
              ? "border-primary/60 bg-primary/15"
              : "border-border bg-background",
          )}
        >
          <span
            className={cn(
              "absolute top-[3px] h-5 w-5 rounded-[2px] transition-[left,background-color] duration-200 motion-reduce:transition-none",
              hide ? "left-[23px] bg-primary" : "left-[3px] bg-muted",
            )}
          />
        </span>
      </label>
      <p
        id={hintId}
        className="mt-1 font-sans text-[0.8125rem] leading-5 text-muted"
      >
        {t("hideIncomeDefaultHint")}
      </p>
    </div>
  );
}
