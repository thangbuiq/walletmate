"use client";

import { useSyncExternalStore } from "react";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { LogOut, Moon, Sun } from "lucide-react";
import { AccountStatus } from "@/components/shared/AccountStatus";
import { PalettePicker } from "@/components/shared/PalettePicker";
import { PrivacySwitch } from "@/components/shared/PrivacySwitch";
import { useCurrencyPreference } from "@/hooks/use-currency-preference";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const noSubscribe = () => () => {};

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
      <p role="heading" aria-level={3} className="eyebrow px-4">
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

export default function SettingsPage() {
  const { t, language, setLanguage } = useI18n();
  const { currency, choose: chooseCurrency } = useCurrencyPreference();
  const { resolvedTheme, setTheme } = useTheme();
  // The theme is only known in the browser: render the server's guess first.
  const mounted = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );

  return (
    <div className="space-y-6">
      <h1>{t("settings")}</h1>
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
          value={mounted && resolvedTheme === "light" ? "light" : "dark"}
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
        <AccountStatus className="py-3" />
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
  );
}
