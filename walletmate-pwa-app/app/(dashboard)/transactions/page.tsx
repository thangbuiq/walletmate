"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { DateRangePicker } from "@/components/shared/DateRangePicker";
import { EditTransactionSheet } from "@/components/shared/EditTransactionSheet";
import { EntryPanel } from "@/components/shared/EntryPanel";
import { ExportExcelButton } from "@/components/shared/ExportExcelButton";
import { RevealButton } from "@/components/shared/RevealButton";
import { TransactionCard } from "@/components/shared/TransactionCard";
import { TransactionsTable } from "@/components/shared/TransactionsTable";
import {
  useTransactions,
  useDeleteTransaction,
} from "@/hooks/use-transactions";
import { useCurrency, useI18n } from "@/lib/i18n";
import { categoryLabel } from "@/lib/categories";
import { playSound } from "@/lib/sound";
import { createStoredChoice } from "@/lib/stored-choice";
import { FileSpreadsheet, LayoutGrid, Search, Table2 } from "lucide-react";
import { useConfirm } from "@/components/ui/confirm-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import { type DateRange } from "react-day-picker";
import type { Transaction } from "@/types";

// Only loaded when the user opens file import.
const BatchTransactionImport = dynamic(
  () =>
    import("@/components/forms/BatchTransactionImport").then(
      (m) => m.BatchTransactionImport,
    ),
  {
    ssr: false,
    loading: () => <div className="skeleton h-40 w-full" aria-hidden="true" />,
  },
);

// "auto" until the user picks: cards on phones, the table on wider screens.
const useViewChoice = createStoredChoice<"auto" | "card" | "table">(
  "walletmate-transactions-view",
  ["auto", "card", "table"],
  "auto",
);

// Same width at which the bottom navigation appears.
const PHONE = "(max-width: 767px)";

function useIsPhone() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(PHONE);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(PHONE).matches,
    () => false,
  );
}

function parseTransactionDate(dateValue: string) {
  return new Date(`${dateValue}T00:00:00`);
}

export default function TransactionsPage() {
  const { t, language } = useI18n();
  const { currency } = useCurrency();
  const { data = [], isLoading } = useTransactions();
  const deleteTransaction = useDeleteTransaction();
  const { confirm } = useConfirm();
  const [viewChoice, setViewMode] = useViewChoice();
  const isPhone = useIsPhone();
  const viewMode =
    viewChoice === "auto" ? (isPhone ? "card" : "table") : viewChoice;
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">(
    "all",
  );
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();

  const categories = useMemo(
    () =>
      Array.from(
        new Set(data.map((transaction) => transaction.category)),
      ).sort(),
    [data],
  );

  const filteredTransactions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const rangeFrom = dateRange?.from;
    const rangeTo = dateRange?.to ?? rangeFrom;
    const rangeStart = rangeFrom
      ? new Date(rangeFrom).setHours(0, 0, 0, 0)
      : undefined;
    const rangeEnd = rangeTo
      ? new Date(rangeTo).setHours(23, 59, 59, 999)
      : undefined;

    return data
      .filter((transaction) => {
        const transactionTime = parseTransactionDate(
          transaction.transactionDate,
        ).getTime();
        const matchesQuery =
          normalizedQuery.length === 0 ||
          transaction.category.toLowerCase().includes(normalizedQuery) ||
          (transaction.description ?? "")
            .toLowerCase()
            .includes(normalizedQuery);
        const matchesType =
          typeFilter === "all" || transaction.type === typeFilter;
        const matchesCategory =
          categoryFilter === "all" || transaction.category === categoryFilter;
        const matchesDateRange =
          rangeStart === undefined ||
          rangeEnd === undefined ||
          (transactionTime >= rangeStart && transactionTime <= rangeEnd);

        return (
          matchesQuery && matchesType && matchesCategory && matchesDateRange
        );
      })
      .sort(
        (a, b) =>
          parseTransactionDate(b.transactionDate).getTime() -
          parseTransactionDate(a.transactionDate).getTime(),
      );
  }, [categoryFilter, data, dateRange, query, typeFilter]);

  const groupedTransactions = useMemo(() => {
    // List is already sorted by date, so a Map keeps the group order.
    const groups = new Map<string, Transaction[]>();
    for (const transaction of filteredTransactions) {
      const items = groups.get(transaction.transactionDate);
      if (items) items.push(transaction);
      else groups.set(transaction.transactionDate, [transaction]);
    }
    return Array.from(groups, ([date, items]) => ({ date, items }));
  }, [filteredTransactions]);

  const formatDateGroup = (dateValue: string) => {
    const date = parseTransactionDate(dateValue);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    if (date.getTime() === today.getTime()) return t("today");
    if (date.getTime() === yesterday.getTime()) return t("yesterday");

    return date.toLocaleDateString(language === "vi" ? "vi-VN" : "en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="space-y-7 animate-in sm:space-y-10">
      {/* Page Heading */}
      <h1 className="font-serif text-[2.1rem] font-normal leading-[1.05] text-foreground sm:text-[3.25rem]">
        {t("transactions")}
      </h1>

      <section className="space-y-4">
        <EntryPanel
          footer={
            <button
              type="button"
              onClick={() => setShowImport((value) => !value)}
              aria-expanded={showImport}
              aria-controls="batch-import"
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-[3px] px-2 font-mono text-[0.7rem] uppercase tracking-[0.08em] text-muted transition-colors hover:text-primary"
            >
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              {showImport ? t("hideImport") : t("importFile")}
            </button>
          }
        />
        {showImport && <BatchTransactionImport />}
      </section>

      {isLoading ? (
        <div className="space-y-3" aria-busy="true">
          <span className="sr-only">{t("loading")}</span>
          {[0, 1, 2, 3].map((key) => (
            <div
              key={key}
              className="skeleton h-16 w-full"
              aria-hidden="true"
            />
          ))}
        </div>
      ) : data.length === 0 ? (
        <p className="text-base text-muted">{t("noTransactions")}</p>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center justify-between gap-3">
              <h2 className="eyebrow block">{t("history")}</h2>
              {/* Show/hide income sits with the list it controls */}
              <RevealButton />
            </div>
            <ExportExcelButton transactions={filteredTransactions} />
          </div>

          <div className="grid gap-3 rounded-[4px] border border-border bg-card p-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="relative block sm:col-span-2 lg:col-span-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("searchTransactions")}
                aria-label={t("searchTransactions")}
                type="search"
                className="min-h-12 w-full rounded-[3px] border border-border bg-background px-9 font-sans text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none sm:min-h-11"
              />
            </label>
            <Select
              value={typeFilter}
              onValueChange={(value) =>
                setTypeFilter(value as "all" | "income" | "expense")
              }
            >
              <SelectTrigger className="min-h-12 sm:min-h-11">
                <SelectValue placeholder={t("allTypes") as string} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allTypes")}</SelectItem>
                <SelectItem value="expense">{t("expense")}</SelectItem>
                <SelectItem value="income">{t("income")}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="min-h-12 sm:min-h-11">
                <SelectValue placeholder={t("allCategories") as string} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allCategories")}</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {categoryLabel(category, t)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <DateRangePicker
              value={dateRange}
              onChange={setDateRange}
              className="sm:col-span-2"
            />
          </div>

          <div
            data-segmented
            className="grid grid-cols-2 gap-2 rounded-[3px] border border-border bg-card p-1 sm:inline-grid"
          >
            <Toggle
              type="button"
              pressed={viewMode === "table"}
              onPressedChange={() => setViewMode("table")}
              size="sm"
              className="min-h-12 sm:min-h-11"
            >
              <Table2 className="h-4 w-4" />
              {t("tableView")}
            </Toggle>
            <Toggle
              type="button"
              pressed={viewMode === "card"}
              onPressedChange={() => setViewMode("card")}
              size="sm"
              className="min-h-12 sm:min-h-11"
            >
              <LayoutGrid className="h-4 w-4" />
              {t("cardsView")}
            </Toggle>
          </div>

          {filteredTransactions.length === 0 ? (
            <p className="rounded-[4px] border border-border bg-card p-4 text-sm text-muted">
              {t("noMatchingTransactions")}
            </p>
          ) : viewMode === "table" ? (
            <div className="space-y-2">
              <p className="rounded-[3px] border border-border bg-card px-3 py-2 font-sans text-sm text-muted">
                {t("deleteInCardViewTip")}
              </p>
              <TransactionsTable
                transactions={filteredTransactions}
                currency={currency}
              />
            </div>
          ) : (
            <div className="space-y-5">
              {groupedTransactions.map((group) => (
                <div key={group.date} className="space-y-2">
                  <p className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-primary">
                    {formatDateGroup(group.date)}
                  </p>
                  <div className="space-y-3">
                    {group.items.map((transaction) => (
                      <TransactionCard
                        key={transaction.id}
                        transaction={transaction}
                        currency={currency}
                        onEdit={() => setEditing(transaction)}
                        onDelete={async () => {
                          if (
                            await confirm({
                              title: t("deleteTitle"),
                              description: t("deleteConfirm"),
                              confirmText: t("delete"),
                            })
                          ) {
                            playSound("remove");
                            deleteTransaction.mutate(transaction.id);
                          }
                        }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {editing && (
        <EditTransactionSheet
          transaction={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
