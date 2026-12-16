"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { categoriesFor, categoryForType } from "@/lib/categories";
import { useCurrency, useI18n } from "@/lib/i18n";
import { relativeDay } from "@/lib/relative-day";
import { CURRENCIES } from "@/lib/money";
import { formatNumberInput, parseNumberInput } from "@/lib/utils";
import type { ParsedExpense } from "@/lib/validations/parse";
import type { CurrencyCode } from "@/types";

/** Without a currency the user's default is used. */
export type TransactionDraft = ParsedExpense & { currency?: CurrencyCode };

export function todayIso() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

const labelClass =
  "font-mono text-[0.7rem] uppercase tracking-[0.1em] text-foreground";
const inputClass =
  "min-h-11 w-full rounded-[3px] border border-border bg-transparent px-3 font-mono text-sm text-foreground focus:border-primary focus:outline-none sm:w-44 sm:px-2 sm:py-1 sm:text-right";
const rowClass =
  "flex flex-col gap-1 text-sm sm:flex-row sm:items-center sm:justify-between";

/**
 * The editable fields of a transaction. Shared by the AI review step and the
 * manual entry form so both behave the same.
 */
export function TransactionFields({
  value,
  onChange,
  idPrefix,
  autoFocusAmount = false,
  currencyLocked = false,
}: {
  value: TransactionDraft;
  onChange: (next: TransactionDraft) => void;
  idPrefix: string;
  autoFocusAmount?: boolean;
  /** A saved record keeps the currency it was entered in. */
  currencyLocked?: boolean;
}) {
  const { t, language } = useI18n();
  const { currency: defaultCurrency } = useCurrency();
  const currency = value.currency ?? defaultCurrency;

  const update = <K extends keyof TransactionDraft>(
    field: K,
    fieldValue: TransactionDraft[K],
  ) => onChange({ ...value, [field]: fieldValue });

  return (
    <div className="space-y-4 sm:space-y-3">
      {/* Type */}
      <div>
        <div
          role="radiogroup"
          aria-label={t("type")}
          data-segmented
          className="grid grid-cols-2 gap-1 rounded-[3px] border border-border p-0.5"
        >
          {(["expense", "income"] as const).map((type) => {
            const active = value.type === type;
            const activeClass =
              type === "expense"
                ? "bg-destructive/15 text-destructive"
                : "bg-success/15 text-success";
            return (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() =>
                  // Income and spending have different categories.
                  onChange({
                    ...value,
                    type,
                    category: categoryForType(value.category, type),
                  })
                }
                className={`min-h-11 cursor-pointer rounded-[2px] px-3 font-mono text-[0.7rem] uppercase tracking-[0.08em] transition-colors sm:min-h-0 sm:py-1 ${
                  active ? activeClass : "text-muted hover:text-foreground"
                }`}
              >
                {t(type)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Amount */}
      <div className={rowClass}>
        <label htmlFor={`${idPrefix}-amount`} className={labelClass}>
          {t("amount")}
        </label>
        <div className="flex items-stretch gap-2">
          <input
            id={`${idPrefix}-amount`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            autoFocus={autoFocusAmount}
            placeholder="0"
            value={
              value.amount ? formatNumberInput(value.amount, language) : ""
            }
            onChange={(e) => update("amount", parseNumberInput(e.target.value))}
            className={`${inputClass} min-w-0 flex-1 ${
              value.type === "expense" ? "text-destructive" : "text-success"
            }`}
          />
          {/* The unit is saved with the entry, so it is chosen right here. */}
          <div
            role="radiogroup"
            aria-label={t("currencyLabel")}
            title={currencyLocked ? t("currencyLocked") : undefined}
            data-segmented
            className="grid shrink-0 grid-cols-2 gap-0.5 rounded-[3px] border border-border p-0.5"
          >
            {CURRENCIES.map((code) => {
              const active = currency === code;
              return (
                <button
                  key={code}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={currencyLocked && !active}
                  onClick={() => update("currency", code)}
                  className={`min-h-10 min-w-12 cursor-pointer rounded-[2px] px-2 font-mono text-[0.7rem] tracking-[0.06em] transition-colors disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0 ${
                    active
                      ? "bg-primary/15 text-primary"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {code}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category */}
      <div className={rowClass}>
        <label htmlFor={`${idPrefix}-category`} className={labelClass}>
          {t("category")}
        </label>
        <Select
          // Remount when the list changes (income vs spending): Radix keeps
          // the old item labels otherwise and shows the placeholder.
          key={value.type}
          value={value.category}
          onValueChange={(category) => update("category", category)}
        >
          <SelectTrigger
            id={`${idPrefix}-category`}
            className="min-h-11 w-full bg-transparent font-mono sm:w-44"
          >
            <SelectValue placeholder={t("category")} />
          </SelectTrigger>
          <SelectContent>
            {categoriesFor(value.type).map((category) => (
              <SelectItem key={category.value} value={category.value}>
                {t(category.labelKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Date */}
      <div className={rowClass}>
        <label htmlFor={`${idPrefix}-date`} className={labelClass}>
          {t("date")}
          {value.transactionDate && (
            <span className="text-muted">
              {" · "}
              {relativeDay(value.transactionDate, todayIso(), language)}
            </span>
          )}
        </label>
        <input
          id={`${idPrefix}-date`}
          type="date"
          value={value.transactionDate}
          onChange={(e) => update("transactionDate", e.target.value)}
          className={inputClass}
        />
      </div>

      {/* Note */}
      <div className={rowClass}>
        <label htmlFor={`${idPrefix}-description`} className={labelClass}>
          {t("note")}
        </label>
        <input
          id={`${idPrefix}-description`}
          type="text"
          maxLength={200}
          value={value.description}
          onChange={(e) => update("description", e.target.value)}
          className={inputClass}
        />
      </div>
    </div>
  );
}
