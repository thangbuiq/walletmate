"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, SunMoon } from "lucide-react";
import { Segmented } from "@/components/ui/segmented";
import { useI18n } from "@/lib/i18n";

const noSubscribe = () => () => {};

/** Follow the device (default), or pin light or dark. */
export function ThemeModeSwitch() {
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  // The saved choice is only known in the browser.
  const mounted = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );

  const options = [
    { value: "system", text: t("themeSystem"), Icon: SunMoon },
    { value: "light", text: t("themeLight"), Icon: Sun },
    { value: "dark", text: t("themeDark"), Icon: Moon },
  ].map(({ value, text, Icon }) => ({
    value,
    label: (
      <>
        <Icon className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">{text}</span>
      </>
    ),
  }));

  return (
    <Segmented
      label={t("lightDark")}
      value={(mounted && theme) || "system"}
      options={options}
      onChange={setTheme}
    />
  );
}
