"use client";

import { useMemo } from "react";
import { AlertTriangle, PiggyBank, Sparkles } from "lucide-react";
import { categoryLabel } from "@/lib/categories";
import { useI18n } from "@/lib/i18n";
import { buildTips, fillTemplate, type TipKind } from "@/lib/tips";
import { formatCurrency } from "@/lib/utils";
import type { Transaction } from "@/types";

const ICONS: Record<TipKind, typeof Sparkles> = {
  warning: AlertTriangle,
  savings: PiggyBank,
  success: Sparkles,
};

const STYLES: Record<TipKind, string> = {
  warning: "border-destructive/30 bg-destructive/5 text-destructive",
  savings: "border-primary/30 bg-primary/5 text-primary",
  success: "border-success/30 bg-success/5 text-success",
};

/** Free saving tips, computed on the device. */
export function DailyTips({
  transactions,
  currency,
}: {
  transactions: Transaction[];
  currency: string;
}) {
  const { t, language } = useI18n();
  const decimal = new Intl.NumberFormat(language === "vi" ? "vi-VN" : "en-US", {
    maximumFractionDigits: 1,
  });
  const tips = useMemo(() => buildTips(transactions), [transactions]);

  return (
    <div className="space-y-3">
      {tips.length === 0 ? (
        <p className="rounded-[4px] border border-border bg-card p-4 font-sans text-sm text-muted">
          {t("tipsEmpty")}
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-3">
          {tips.map((tip) => {
            const Icon = ICONS[tip.kind];
            const values: Record<string, string | number> = { ...tip.values };
            if (typeof values.ratio === "number") {
              values.ratio = decimal.format(values.ratio);
            }
            if (typeof values.category === "string") {
              values.category = categoryLabel(values.category, t);
            }
            for (const [name, amount] of Object.entries(tip.amounts)) {
              values[name] = formatCurrency(amount, currency);
            }
            return (
              <li
                key={tip.id}
                className={`flex gap-3 rounded-[4px] border p-4 ${STYLES[tip.kind]}`}
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p className="font-sans text-sm leading-6 text-foreground">
                  {fillTemplate(t(tip.messageKey), values)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
