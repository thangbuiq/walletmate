"use client";

import { AlertTriangle, Check, ChevronDown, X } from "lucide-react";
import {
  TransactionFields,
  todayIso,
  type TransactionDraft,
} from "@/components/forms/TransactionFields";
import { categoryLabel } from "@/lib/categories";
import { useCurrency, useI18n } from "@/lib/i18n";
import { relativeDay } from "@/lib/relative-day";
import { reviewTotals } from "@/lib/review";
import { fillTemplate } from "@/lib/tips";
import { cn, formatCurrency } from "@/lib/utils";
import type { CurrencyCode } from "@/types";

/** A draft under review. `key` is stable while items are removed or edited. */
export type ReviewItem = {
  key: number;
  draft: TransactionDraft;
  /** The API was not sure (rules fallback): ask the user to look. */
  flagged: boolean;
};

export function isSavable(item: ReviewItem): boolean {
  return item.draft.amount > 0;
}

type Props = {
  items: ReviewItem[];
  fromRules: boolean;
  expandedKey: number | null;
  onExpand: (key: number | null) => void;
  onChange: (key: number, draft: TransactionDraft) => void;
  onRemove: (key: number) => void;
  onApprove: () => void;
  onReject: () => void;
};

/**
 * Review step of the smart input. One transaction: its full form. Several:
 * a compact list (description, category, amount) where one row at a time
 * opens to edit, with the totals on the way to "Approve all".
 */
export function DraftReview({
  items,
  fromRules,
  expandedKey,
  onExpand,
  onChange,
  onRemove,
  onApprove,
  onReject,
}: Props) {
  const { t } = useI18n();
  const { currency: defaultCurrency } = useCurrency();
  const many = items.length > 1;

  return (
    <div className="relative z-30 mt-3 w-full rounded-[4px] border border-border bg-card p-4 shadow-lg sat-pop sm:p-5">
      <p className="mb-3 font-mono text-[0.7rem] uppercase tracking-[0.15em] text-foreground">
        {many
          ? fillTemplate(t("previewTitleMany"), { count: items.length })
          : t("previewTitle")}
      </p>

      {fromRules && (
        <p className="mb-3 flex items-start gap-2 rounded-[3px] border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-foreground">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-warning"
            aria-hidden="true"
          />
          {t("ruleFallbackNotice")}
        </p>
      )}

      {many ? (
        <ul className="space-y-1.5">
          {items.map((item) => (
            <DraftRow
              key={item.key}
              item={item}
              open={expandedKey === item.key}
              defaultCurrency={defaultCurrency}
              onToggle={() =>
                onExpand(expandedKey === item.key ? null : item.key)
              }
              onChange={(draft) => onChange(item.key, draft)}
              onRemove={() => onRemove(item.key)}
            />
          ))}
        </ul>
      ) : (
        items[0] && (
          <div className="rounded-[3px] border border-border bg-background p-3 sm:p-4">
            <TransactionFields
              value={items[0].draft}
              onChange={(draft) => onChange(items[0].key, draft)}
              idPrefix={`review-${items[0].key}`}
            />
          </div>
        )
      )}

      {many && <Totals items={items} defaultCurrency={defaultCurrency} />}

      <div className="mt-4 flex flex-col gap-2 min-[430px]:flex-row">
        <button
          type="button"
          onClick={onApprove}
          className="key-press flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[3px] bg-primary px-4 font-mono text-[0.8rem] uppercase tracking-[0.08em] text-primary-foreground transition-opacity hover:opacity-85"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          {many ? `${t("approveAll")} (${items.length})` : t("approve")}
        </button>
        <button
          type="button"
          onClick={onReject}
          className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[3px] border border-border px-5 font-mono text-[0.8rem] uppercase tracking-[0.08em] text-muted transition-colors hover:border-primary hover:text-primary"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          {t("reject")}
        </button>
      </div>
    </div>
  );
}

function DraftRow({
  item,
  open,
  defaultCurrency,
  onToggle,
  onChange,
  onRemove,
}: {
  item: ReviewItem;
  open: boolean;
  defaultCurrency: CurrencyCode;
  onToggle: () => void;
  onChange: (draft: TransactionDraft) => void;
  onRemove: () => void;
}) {
  const { t, language } = useI18n();
  const { draft, flagged, key } = item;
  const income = draft.type === "income";
  const missingAmount = !isSavable(item);
  const category = categoryLabel(draft.category, t);
  const today = todayIso();
  const when =
    draft.transactionDate !== today
      ? relativeDay(draft.transactionDate, today, language)
      : null;

  return (
    <li
      className={cn(
        "rounded-[3px] border bg-background transition-colors",
        missingAmount
          ? "border-destructive/50"
          : flagged
            ? "border-warning/60"
            : "border-border",
        open && "border-primary/60",
      )}
    >
      <div className="flex items-center gap-1 pl-3 pr-1">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={`draft-${key}`}
          aria-label={`${t("editDraft")}: ${draft.description || category}`}
          className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
        >
          <span
            className={cn(
              "h-2 w-2 shrink-0 rounded-full",
              income ? "bg-success" : "bg-destructive",
            )}
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm text-foreground">
              {draft.description || category}
            </span>
            <span className="mt-0.5 flex items-center gap-1.5 truncate font-mono text-[0.65rem] uppercase tracking-[0.1em] text-muted">
              <span className="truncate">{category}</span>
              {when && <span className="shrink-0">· {when}</span>}
              {flagged && !missingAmount && (
                <span className="inline-flex items-center gap-1 text-warning">
                  · <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  {t("reviewCheck")}
                </span>
              )}
            </span>
          </span>
          <span
            className={cn(
              "shrink-0 font-mono text-sm tabular-nums",
              missingAmount
                ? "text-destructive"
                : income
                  ? "text-success"
                  : "text-foreground",
            )}
          >
            {missingAmount
              ? "—"
              : `${income ? "+" : ""}${formatCurrency(
                  draft.amount,
                  draft.currency ?? defaultCurrency,
                )}`}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-muted transition-transform",
              open && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[3px] text-muted transition-colors hover:bg-destructive/10 hover:text-destructive"
          aria-label={`${t("removeDraft")}: ${draft.description || category}`}
          title={t("removeDraft")}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      {open && (
        <div id={`draft-${key}`} className="border-t border-border p-3 sm:p-4">
          <TransactionFields
            value={draft}
            onChange={onChange}
            idPrefix={`review-${key}`}
          />
        </div>
      )}
    </li>
  );
}

function Totals({
  items,
  defaultCurrency,
}: {
  items: ReviewItem[];
  defaultCurrency: CurrencyCode;
}) {
  const { t } = useI18n();
  const totals = reviewTotals(
    items.map((item) => item.draft),
    defaultCurrency,
  );
  const line = (sums: Map<CurrencyCode, number>, sign: string) =>
    [...sums]
      .map(([code, value]) => `${sign}${formatCurrency(value, code)}`)
      .join(" · ");

  return (
    <div className="mt-3 flex flex-wrap justify-end gap-x-5 gap-y-1 border-t border-dashed border-border pt-3 font-mono text-sm">
      {totals.expense.size > 0 && (
        <div className="flex items-baseline gap-2">
          <span className="text-[0.65rem] uppercase tracking-[0.12em] text-muted">
            {t("reviewSpent")}
          </span>
          <span className="tabular-nums text-foreground">
            {line(totals.expense, "")}
          </span>
        </div>
      )}
      {totals.income.size > 0 && (
        <div className="flex items-baseline gap-2">
          <span className="text-[0.65rem] uppercase tracking-[0.12em] text-muted">
            {t("reviewReceived")}
          </span>
          <span className="tabular-nums text-success">
            {line(totals.income, "+")}
          </span>
        </div>
      )}
    </div>
  );
}
