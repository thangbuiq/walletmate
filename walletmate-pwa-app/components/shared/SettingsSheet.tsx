"use client";

import { useEffect, useId, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { LogOut, Moon, Sun } from "lucide-react";
import { PalettePicker } from "@/components/shared/PalettePicker";
import { PrivacySwitch } from "@/components/shared/PrivacySwitch";
import { useCurrencyPreference } from "@/hooks/use-currency-preference";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const CLOSE_DRAG_PX = 80;

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      {/* Not an <h3>: the global serif heading style would override this. */}
      <p
        role="heading"
        aria-level={3}
        className="px-4 font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-muted"
      >
        {title}
      </p>
      <div className="divide-y divide-border overflow-hidden rounded-[4px] border border-border bg-card px-4">
        {children}
      </div>
    </section>
  );
}

function Segmented<T extends string>({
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

/**
 * iOS-style bottom sheet for settings. Close by dragging the grabber down,
 * tapping outside, or Escape.
 */
export function SettingsSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t, language, setLanguage } = useI18n();
  const { currency, choose: chooseCurrency } = useCurrencyPreference();
  const { resolvedTheme, setTheme } = useTheme();
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    sheetRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const endDrag = () => {
    if (dragY > CLOSE_DRAG_PX) onClose();
    dragStart.current = null;
    setDragY(0);
  };

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <button
        type="button"
        aria-label={t("close")}
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-black/50 motion-safe:animate-[fade-in_150ms_ease-out]"
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={dragY ? { transform: `translateY(${dragY}px)` } : undefined}
        className="absolute inset-x-0 bottom-0 max-h-[90svh] overflow-y-auto rounded-t-[16px] border-t border-border bg-background pb-[max(env(safe-area-inset-bottom),1rem)] outline-none motion-safe:animate-[slideUp_220ms_ease-out]"
      >
        <div
          className="sticky top-0 z-10 bg-background/95 px-4 pb-3 pt-2 backdrop-blur touch-none"
          onPointerDown={(event) => {
            // Capturing the pointer would swallow the Done button's click.
            if ((event.target as HTMLElement).closest("button")) return;
            dragStart.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (dragStart.current === null) return;
            setDragY(Math.max(0, event.clientY - dragStart.current));
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div
            aria-hidden="true"
            className="mx-auto mb-3 h-[5px] w-9 rounded-full bg-muted/50"
          />
          <div className="flex items-center justify-between">
            <h2
              id={titleId}
              className="font-serif text-[1.25rem] text-foreground"
            >
              {t("settings")}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 min-w-11 cursor-pointer rounded-[3px] px-2 font-sans text-[1rem] font-medium text-primary"
            >
              {t("done")}
            </button>
          </div>
        </div>

        <div className="space-y-6 px-4 pt-2">
          <Section title={t("privacySection")}>
            <PrivacySwitch className="py-3" />
          </Section>

          <Section title={t("displaySection")}>
            <Segmented
              label={t("language")}
              value={language}
              options={[
                { value: "vi", label: "VI" },
                { value: "en", label: "EN" },
              ]}
              onChange={setLanguage}
            />
            <Segmented
              label={t("currencyLabel")}
              value={currency}
              options={[
                { value: "VND", label: "₫ VND" },
                { value: "USD", label: "$ USD" },
              ]}
              onChange={chooseCurrency}
            />
            <Segmented
              label={t("lightDark")}
              value={resolvedTheme === "light" ? "light" : "dark"}
              options={[
                {
                  value: "light",
                  label: (
                    <>
                      <Sun className="h-4 w-4" aria-hidden="true" />
                      <span className="sr-only">{t("themeLight")}</span>
                    </>
                  ),
                },
                {
                  value: "dark",
                  label: (
                    <>
                      <Moon className="h-4 w-4" aria-hidden="true" />
                      <span className="sr-only">{t("themeDark")}</span>
                    </>
                  ),
                },
              ]}
              onChange={setTheme}
            />
            <div className="py-3">
              <p className="mb-2 font-sans text-[1rem] text-foreground">
                {t("colorTheme")}
              </p>
              <PalettePicker />
            </div>
          </Section>

          <Section title={t("account")}>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              data-row
              className="-mx-4 flex min-h-11 w-[calc(100%+2rem)] cursor-pointer items-center gap-3 px-4 py-3 text-left font-sans text-[1rem] text-destructive"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {t("signOut")}
            </button>
          </Section>
        </div>
      </div>
    </div>
  );
}
