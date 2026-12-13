"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import {
  useCurrencyPreference,
  useSyncCurrencyPreference,
} from "@/hooks/use-currency-preference";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { CurrencyCode } from "@/types";

const OPTIONS: {
  value: CurrencyCode;
  symbol: string;
  nameKey: "currencyVnd" | "currencyUsd";
}[] = [
  { value: "VND", symbol: "₫", nameKey: "currencyVnd" },
  { value: "USD", symbol: "$", nameKey: "currencyUsd" },
];

/**
 * Asked once per account: which currency the user enters money in. It is the
 * default for new entries; each entry can still pick another one.
 */
export function CurrencyOnboarding() {
  const { t } = useI18n();
  const { currency, needsChoice, choose } = useCurrencyPreference();
  useSyncCurrencyPreference();
  const [picked, setPicked] = useState<CurrencyCode | null>(null);

  if (!needsChoice) return null;
  const selected = picked ?? currency;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
      <div className="fixed inset-0 bg-background/80 backdrop-blur-sm" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="currency-onboarding-title"
        className="relative w-full max-w-md rounded-t-[16px] border border-border bg-card p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-lg sm:rounded-[8px] sm:pb-6"
      >
        <p
          id="currency-onboarding-title"
          role="heading"
          aria-level={2}
          className="font-serif text-[1.5rem] leading-tight text-foreground"
        >
          {t("currencyOnboardingTitle")}
        </p>
        <p className="mt-2 font-sans text-sm leading-6 text-muted">
          {t("currencyOnboardingDescription")}
        </p>
        <div role="radiogroup" className="mt-5 grid grid-cols-2 gap-3">
          {OPTIONS.map((option) => {
            const active = selected === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPicked(option.value)}
                className={cn(
                  "relative flex cursor-pointer flex-col items-start gap-1 rounded-[6px] border p-4 text-left transition-colors",
                  active
                    ? "border-primary bg-primary/10"
                    : "border-border hover:border-muted",
                )}
              >
                <span className="font-mono text-2xl text-foreground">
                  {option.symbol}
                </span>
                <span className="font-mono text-sm text-foreground">
                  {option.value}
                </span>
                <span className="font-sans text-xs text-muted">
                  {t(option.nameKey)}
                </span>
                {active && (
                  <Check
                    className="absolute right-3 top-3 h-4 w-4 text-primary"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => choose(selected)}
          className="mt-5 flex min-h-12 w-full cursor-pointer items-center justify-center rounded-[4px] bg-primary font-mono text-sm uppercase tracking-[0.08em] text-primary-foreground"
        >
          {t("currencyOnboardingConfirm")}
        </button>
      </div>
    </div>
  );
}
