"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";
import {
  AccountStatus,
  useIsDemoAccount,
} from "@/components/shared/AccountStatus";
import { PalettePicker } from "@/components/shared/PalettePicker";
import { PrivacySwitch } from "@/components/shared/PrivacySwitch";
import { SoundSwitch } from "@/components/shared/SoundSwitch";
import { ThemeModeSwitch } from "@/components/shared/ThemeModeSwitch";
import { Segmented } from "@/components/ui/segmented";
import { useCurrencyPreference } from "@/hooks/use-currency-preference";
import { useI18n } from "@/lib/i18n";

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

export default function SettingsPage() {
  const { t, language, setLanguage } = useI18n();
  const { currency, choose: chooseCurrency } = useCurrencyPreference();
  const isDemo = useIsDemoAccount();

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
        <ThemeModeSwitch />
        <div className="py-3">
          <p className="mb-2 font-sans text-[1rem] text-foreground">
            {t("colorTheme")}
          </p>
          <PalettePicker />
        </div>
      </Section>

      <Section title={t("feedbackSection")}>
        <SoundSwitch className="py-3" />
      </Section>

      <Section title={t("account")}>
        <AccountStatus className="py-3" />
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/#login" })}
          data-row
          className="-mx-4 flex min-h-11 w-[calc(100%+2rem)] cursor-pointer items-center gap-3 px-4 py-3 text-left font-sans text-[1rem] text-destructive"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {t(isDemo ? "exitDemo" : "signOut")}
        </button>
      </Section>
    </div>
  );
}
