"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ReceiptText, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n, type TranslationKey } from "@/lib/i18n";

const navItems = [
  { href: "/dashboard", label: "dashboard", icon: Home },
  { href: "/transactions", label: "transactions", icon: ReceiptText },
  { href: "/settings", label: "settings", icon: Settings },
] as const;

const tabClass =
  "flex min-h-[68px] w-full cursor-pointer touch-manipulation flex-col items-center justify-center rounded-[3px] border border-transparent transition-colors";

export function BottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 backdrop-blur-[12px] md:hidden">
      <ul className="grid grid-cols-3 gap-1">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                data-tab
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
      </ul>
    </nav>
  );
}
