"use client";

import { Eye, EyeOff } from "lucide-react";
import { useIncomeVisibility } from "@/components/shared/IncomeVisibility";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Header eye button: shows or hides all income on the current screen. */
export function RevealButton({ className }: { className?: string }) {
  const { t } = useI18n();
  const { revealed, toggleRevealed } = useIncomeVisibility();
  const Icon = revealed ? Eye : EyeOff;
  const label = revealed ? t("hideIncomeAmounts") : t("showIncomeAmounts");
  const shortLabel = revealed ? t("hideIncomeShort") : t("showIncomeShort");

  return (
    <>
      <button
        type="button"
        onClick={toggleRevealed}
        aria-pressed={revealed}
        aria-label={label}
        title={label}
        className={cn(
          "inline-flex h-11 min-w-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-[3px] border border-border bg-card px-3 text-foreground transition-colors active:bg-primary/15 aria-pressed:border-primary/40 aria-pressed:text-primary",
          className,
        )}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        {/* Always labelled: an eye icon alone is easy to misread. */}
        <span className="whitespace-nowrap font-sans text-[0.8125rem]">
          {shortLabel}
        </span>
      </button>
      <span className="sr-only" aria-live="polite">
        {revealed ? t("incomeShownAnnounce") : ""}
      </span>
    </>
  );
}
