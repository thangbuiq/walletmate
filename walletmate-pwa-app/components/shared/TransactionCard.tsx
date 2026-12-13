import { formatCurrency } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { formatMaskedCurrency } from "@/lib/privacy";
import { MaskedAmount } from "@/components/shared/MaskedAmount";
import { categoryLabel } from "@/lib/categories";
import { fillTemplate } from "@/lib/tips";
import type { Transaction } from "@/types";

export function TransactionCard({
  transaction,
  currency = "VND",
}: {
  transaction: Transaction;
  currency?: string;
}) {
  const { t } = useI18n();
  // Shown in the unit it was entered in; converted value only as a hint.
  const entered = transaction.currency ?? currency;
  const enteredAmount = transaction.originalAmount ?? transaction.amount;
  const converted = entered !== currency;
  const sensitive = transaction.type === "income";

  // Two short lines: the year is noise in a recent list.
  const [, month, day] = transaction.transactionDate.split("-");

  return (
    <article className="rounded-[4px] border border-border bg-card px-3.5 py-2.5 transition-colors hover:border-muted">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h4 className="truncate font-sans text-[0.95rem] font-medium leading-snug text-foreground">
            {categoryLabel(transaction.category, t)}
          </h4>
          <p className="truncate font-sans text-[0.8rem] leading-snug text-muted">
            {day}/{month} · {transaction.description || t("noDescription")}
          </p>
          {transaction.syncStatus === "pending" && (
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.08em] text-muted">
              {t("pendingSync")}
            </p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <div
            className={`display-number whitespace-nowrap font-mono text-lg font-medium ${
              transaction.type === "expense"
                ? "text-destructive"
                : "text-success"
            }`}
          >
            {transaction.type === "expense" ? "-" : "+"}
            <MaskedAmount
              value={formatCurrency(enteredAmount, entered)}
              mask={formatMaskedCurrency(entered)}
              sensitive={sensitive}
            />
          </div>
          {converted && (
            <p className="font-mono text-[0.7rem] text-muted">
              <MaskedAmount
                value={fillTemplate(t("convertedApprox"), {
                  amount: formatCurrency(transaction.amount, currency),
                })}
                mask={formatMaskedCurrency(currency)}
                sensitive={sensitive}
              />
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
