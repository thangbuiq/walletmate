"use client";

import { useMemo, useSyncExternalStore } from "react";
import { Flame, TrendingDown, TrendingUp } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { fillTemplate } from "@/lib/tips";
import { computeTodaySnapshot } from "@/lib/today-snapshot";
import { formatCompactCurrency, toDotCurrency } from "@/lib/utils";
import type { Transaction } from "@/types";

const noopSubscribe = () => () => {};

/**
 * Three quick numbers under the greeting: spent today, spent this month and
 * the logging streak. Spending only, so it is never hidden with income.
 */
export function TodaySnapshot({
  transactions,
  currency,
}: {
  transactions: Transaction[];
  currency: string;
}) {
  const { t } = useI18n();
  // "Today" is the device's day: compute on the client only.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const snap = useMemo(
    () => (mounted ? computeTodaySnapshot(transactions) : null),
    [mounted, transactions],
  );

  const change = snap?.monthChangePct ?? null;
  const ChangeIcon = change !== null && change > 0 ? TrendingUp : TrendingDown;

  return (
    <dl className="grid grid-cols-3 divide-x divide-border rounded-[4px] border border-border bg-card">
      <div className="min-w-0 px-2.5 py-3 sm:px-5 sm:py-4">
        <dt className="font-sans text-xs text-muted">{t("snapshotToday")}</dt>
        <dd className="display-number mt-1 truncate font-mono text-[1.05rem] font-medium text-foreground min-[430px]:text-xl sm:text-2xl">
          {snap
            ? toDotCurrency(formatCompactCurrency(snap.spentToday, currency))
            : " "}
        </dd>
        <dd className="mt-0.5 font-sans text-[0.75rem] leading-tight text-muted">
          {snap
            ? snap.countToday > 0
              ? fillTemplate(t("snapshotEntries"), { n: snap.countToday })
              : t("snapshotNothingYet")
            : " "}
        </dd>
      </div>
      <div className="min-w-0 px-2.5 py-3 sm:px-5 sm:py-4">
        <dt className="font-sans text-xs text-muted">{t("snapshotMonth")}</dt>
        <dd className="display-number mt-1 truncate font-mono text-[1.05rem] font-medium text-foreground min-[430px]:text-xl sm:text-2xl">
          {snap
            ? toDotCurrency(formatCompactCurrency(snap.spentMonth, currency))
            : " "}
        </dd>
        <dd
          className={`mt-0.5 flex items-center gap-1 font-sans text-[0.75rem] leading-tight ${
            change === null
              ? "text-muted"
              : change > 0
                ? "text-destructive"
                : "text-success"
          }`}
        >
          {change !== null ? (
            <>
              <ChangeIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
              {fillTemplate(t("snapshotVsLastMonth"), {
                pct: `${change > 0 ? "+" : ""}${change}`,
              })}
            </>
          ) : (
            " "
          )}
        </dd>
      </div>
      <div className="min-w-0 px-2.5 py-3 sm:px-5 sm:py-4">
        <dt className="font-sans text-xs text-muted">{t("snapshotStreak")}</dt>
        <dd className="display-number mt-1 flex items-center gap-1 truncate font-mono text-[1.05rem] font-medium text-foreground min-[430px]:text-xl sm:text-2xl">
          <Flame
            className={`h-4 w-4 shrink-0 ${snap && snap.currentStreak > 0 ? "text-warning" : "text-muted"}`}
            aria-hidden="true"
          />
          {snap
            ? fillTemplate(t("snapshotDays"), { n: snap.currentStreak })
            : " "}
        </dd>
        <dd className="mt-0.5 font-sans text-[0.75rem] leading-tight text-muted">
          {snap
            ? fillTemplate(t("snapshotBest"), { n: snap.longestStreak })
            : " "}
        </dd>
      </div>
    </dl>
  );
}
