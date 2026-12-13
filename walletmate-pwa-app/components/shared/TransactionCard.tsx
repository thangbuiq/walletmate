import { Pencil, Trash2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { formatMaskedCurrency } from "@/lib/privacy";
import { MaskedAmount } from "@/components/shared/MaskedAmount";
import { categoryLabel } from "@/lib/categories";
import { fillTemplate } from "@/lib/tips";
import type { Transaction } from "@/types";

const actionClass =
  "flex min-h-11 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-[3px] border border-border font-mono text-[0.7rem] uppercase tracking-[0.08em] transition-colors active:bg-primary/15";

export function TransactionCard({
  transaction,
  currency = "VND",
  onEdit,
  onDelete,
}: {
  transaction: Transaction;
  currency?: string;
  /** With both, the card gets its own edit and delete buttons. */
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const { t } = useI18n();
  // Shown in the unit it was entered in; converted value only as a hint.
  const entered = transaction.currency ?? currency;
  const enteredAmount = transaction.originalAmount ?? transaction.amount;
  const converted = entered !== currency;
  const sensitive = transaction.type === "income";

  // The year is noise in a recent list.
  const [, month, day] = transaction.transactionDate.split("-");
  const actions = onEdit && onDelete;
  // The note tells rows apart ("Milk tea", not yet another "Food"); without
  // one the category stands in and is not repeated underneath.
  const category = categoryLabel(transaction.category, t);
  const note = transaction.description?.trim();
  // A list with buttons is grouped by day, so the date would only repeat.
  const details = [actions ? null : `${day}/${month}`, note ? category : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="rounded-[4px] border border-border bg-card px-3.5 py-2.5 transition-colors hover:border-muted">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h4 className="truncate font-sans text-[0.95rem] font-medium leading-snug text-foreground">
            {note || category}
          </h4>
          {details && (
            <p className="truncate font-sans text-[0.8rem] leading-snug text-muted">
              {details}
            </p>
          )}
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
      {actions && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onEdit}
            className={`${actionClass} text-foreground`}
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            {t("edit")}
          </button>
          <button
            type="button"
            onClick={onDelete}
            className={`${actionClass} text-destructive`}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {t("delete")}
          </button>
        </div>
      )}
    </article>
  );
}
