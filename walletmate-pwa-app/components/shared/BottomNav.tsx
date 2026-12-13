"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ReceiptText, Settings } from "lucide-react";
import { SettingsSheet } from "@/components/shared/SettingsSheet";
import { cn } from "@/lib/utils";
import { useI18n, type TranslationKey } from "@/lib/i18n";

const navItems = [
  { href: "/dashboard", label: "dashboard", icon: Home },
  { href: "/transactions", label: "transactions", icon: ReceiptText },
] as const;

const tabClass =
  "flex min-h-[60px] w-full cursor-pointer touch-manipulation flex-col items-center justify-center rounded-[3px] border border-transparent transition-colors";

export function BottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const closeSettings = useCallback(() => setIsSettingsOpen(false), []);

  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-1.5 backdrop-blur-[12px] md:hidden">
        <ul className="grid grid-cols-3 gap-1">
          {navItems.map((item) => {
            const active = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    tabClass,
                    active
                      ? "border-primary/25 bg-primary/10 text-primary"
                      : "text-muted",
                  )}
                >
                  <Icon className="mb-1 h-6 w-6" aria-hidden="true" />
                  <span className="font-mono text-[0.72rem] uppercase tracking-[0.08em]">
                    {t(item.label as TranslationKey)}
                  </span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={isSettingsOpen}
              className={cn(
                tabClass,
                isSettingsOpen
                  ? "border-primary/25 bg-primary/10 text-primary"
                  : "text-muted",
              )}
            >
              <Settings className="mb-1 h-6 w-6" aria-hidden="true" />
              <span className="font-mono text-[0.72rem] uppercase tracking-[0.08em]">
                {t("settings")}
              </span>
            </button>
          </li>
        </ul>
      </nav>
      <SettingsSheet open={isSettingsOpen} onClose={closeSettings} />
    </>
  );
}
