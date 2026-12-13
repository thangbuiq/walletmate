"use client";

import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { categoryLabel } from "@/lib/categories";
import { useI18n } from "@/lib/i18n";
import { formatCurrency } from "@/lib/utils";
import { formatMaskedCurrency } from "@/lib/privacy";
import { MaskedAmount } from "@/components/shared/MaskedAmount";
import type { Transaction } from "@/types";

function SortHeader({
  label,
  column,
}: {
  label: string;
  column: {
    toggleSorting: (desc?: boolean) => void;
    getIsSorted: () => false | "asc" | "desc";
  };
}) {
  return (
    <button
      type="button"
      onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      className="inline-flex items-center gap-1 transition-colors hover:text-primary"
    >
      {label}
      <ArrowUpDown className="h-3.5 w-3.5" />
    </button>
  );
}

export function TransactionsTable({
  transactions,
  currency = "VND",
}: {
  transactions: Transaction[];
  currency?: string;
}) {
  const { t } = useI18n();
  const columns = useMemo<ColumnDef<Transaction>[]>(
    () => [
      {
        accessorKey: "transactionDate",
        header: ({ column }) => (
          <SortHeader label={t("date")} column={column} />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap font-mono text-base font-bold">
            {row.original.transactionDate}
          </span>
        ),
      },
      {
        accessorKey: "type",
        header: t("type"),
        cell: ({ row }) => (
          <span
            className={`font-mono text-[0.75rem] uppercase tracking-[0.08em] ${
              row.original.type === "income"
                ? "text-success"
                : "text-destructive"
            }`}
          >
            {t(row.original.type)}
          </span>
        ),
      },
      {
        accessorKey: "amount",
        header: ({ column }) => (
          <SortHeader label={t("amount")} column={column} />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap font-mono">
            <MaskedAmount
              // In the unit it was entered in (saved with the record).
              value={formatCurrency(
                row.original.originalAmount ?? row.original.amount,
                row.original.currency ?? currency,
              )}
              mask={formatMaskedCurrency(row.original.currency ?? currency)}
              sensitive={row.original.type === "income"}
            />
          </span>
        ),
      },
      {
        accessorKey: "category",
        header: t("category"),
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {categoryLabel(row.original.category, t)}
            {row.original.syncStatus === "pending" && (
              <span className="ml-2 font-mono text-[0.6rem] uppercase text-primary">
                {t("pendingSync")}
              </span>
            )}
          </span>
        ),
      },
      {
        accessorKey: "description",
        header: t("description"),
        cell: ({ row }) => (
          <span className="block min-w-48">
            {row.original.description || t("noDescription")}
          </span>
        ),
      },
    ],
    [currency, t],
  );

  return (
    <DataTable
      columns={columns}
      data={transactions}
      emptyLabel={t("noMatchingTransactions")}
      className="[&_table]:min-w-[780px]"
    />
  );
}
