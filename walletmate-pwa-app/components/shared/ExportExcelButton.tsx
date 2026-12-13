"use client";

import { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { categoryLabel } from "@/lib/categories";
import { useCurrency, useI18n } from "@/lib/i18n";
import type { Transaction } from "@/types";

/** Downloads the given transactions (the current filter) as an .xlsx report. */
export function ExportExcelButton({
  transactions,
}: {
  transactions: Transaction[];
}) {
  const { t, language } = useI18n();
  const { currency } = useCurrency();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      // Loaded on demand: the spreadsheet library is large.
      const { downloadTransactionsXlsx } = await import("@/lib/export/excel");
      await downloadTransactionsXlsx(transactions, {
        language,
        currency,
        categoryLabel: (value) => categoryLabel(value, t),
      });
      toast.success(t("exportDone"));
    } catch {
      toast.error(t("exportFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={run}
      disabled={busy || transactions.length === 0}
      className="flex min-h-11 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-[3px] border border-primary/40 bg-primary/10 px-4 font-sans text-sm font-medium text-primary transition-colors hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {busy ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <FileDown className="h-4 w-4" aria-hidden="true" />
      )}
      {t("exportExcel")}
      <span className="font-mono text-xs opacity-70">
        ({transactions.length})
      </span>
    </button>
  );
}
