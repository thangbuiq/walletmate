"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { AUTH_PRIMARY_BUTTON, AuthShell } from "@/components/shared/AuthShell";
import { AutoDemo } from "@/components/shared/AutoDemo";
import { PalettePicker } from "@/components/shared/PalettePicker";
import { ThemeModeSwitch } from "@/components/shared/ThemeModeSwitch";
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

const STEPS = [
  { id: "currency", title: "onboardingCurrencyTitle" },
  { id: "look", title: "onboardingLookTitle" },
  { id: "tour", title: "onboardingTourTitle" },
] as const;

/**
 * Shown once per new account (and once per device for the demo), one short
 * screen at a time: currency, look, then a self-playing demo of the app.
 */
export function Onboarding() {
  const { t } = useI18n();
  const { currency, needsChoice, choose } = useCurrencyPreference();
  useSyncCurrencyPreference();
  const [picked, setPicked] = useState<CurrencyCode | null>(null);
  const [index, setIndex] = useState(0);

  if (!needsChoice) return null;
  const step = STEPS[index];
  const selected = picked ?? currency;
  const last = index === STEPS.length - 1;

  // Saving the currency marks onboarding done, so it happens at the very end.
  const next = () => (last ? choose(selected) : setIndex(index + 1));

  return (
    // z-50, not higher: the select menus inside are portaled at z-50 too.
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      data-lenis-prevent
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-background"
    >
      <AuthShell
        titleId="onboarding-title"
        title={t(step.title)}
        stepKey={step.id}
        plain={step.id === "tour"}
        footer={
          <div className="space-y-4">
            <div aria-hidden="true" className="flex justify-center gap-1.5">
              {STEPS.map((item, i) => (
                <span
                  key={item.id}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-500",
                    i === index ? "w-6 bg-primary" : "w-1.5 bg-border",
                  )}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={next}
              className={AUTH_PRIMARY_BUTTON}
            >
              {t(last ? "currencyOnboardingConfirm" : "onboardingNext")}
            </button>
          </div>
        }
      >
        {step.id === "currency" && (
          <div
            role="radiogroup"
            aria-label={t("currencyLabel")}
            className="grid grid-cols-2 gap-3"
          >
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
        )}

        {step.id === "look" && (
          <>
            <ThemeModeSwitch />
            <div className="mt-2">
              <PalettePicker />
            </div>
          </>
        )}

        {step.id === "tour" && <AutoDemo currency={selected} />}
      </AuthShell>
    </div>
  );
}
