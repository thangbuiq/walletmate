import { formatCurrency, toDotCurrency } from "@/lib/utils";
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

  return (
    <article className="rounded-[4px] border border-border bg-card p-4 transition-colors hover:border-muted sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-sans text-base font-medium text-foreground">
              {categoryLabel(transaction.category, t)}
            </h4>
            {transaction.syncStatus === "pending" && (
              <span className="inline-flex items-center rounded-[3px] border border-border px-1.5 py-0.5 font-mono text-[0.6rem] uppercase tracking-[0.08em] text-muted">
                {t("pendingSync")}
              </span>
            )}
          </div>
          <p className="mt-1 font-sans text-[0.95rem] leading-6 text-muted">
            {transaction.description || t("noDescription")}
          </p>
        </div>
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <div className="text-right">
            <div
              className={`display-number font-mono text-2xl font-medium [overflow-wrap:anywhere] ${
                transaction.type === "expense"
                  ? "text-destructive"
                  : "text-success"
              }`}
            >
              {transaction.type === "expense" ? "-" : "+"}
              <MaskedAmount
                value={toDotCurrency(formatCurrency(enteredAmount, entered))}
                mask={toDotCurrency(formatMaskedCurrency(entered))}
                sensitive={sensitive}
              />
            </div>
            {converted && (
              <p className="font-mono text-[0.8rem] text-muted">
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
      </div>
      <p className="mt-2 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-muted">
        {transaction.transactionDate}
      </p>
    </article>
  );
}
