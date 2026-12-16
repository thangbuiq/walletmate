"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { DataTable } from "@/components/ui/data-table";
import { Toggle } from "@/components/ui/toggle";
import { ApiError, parseBatchFile } from "@/lib/api";
import { categoryLabel } from "@/lib/categories";
import { playSound } from "@/lib/sound";
import { useCurrency, useI18n, type TranslationKey } from "@/lib/i18n";
import { formatCurrency } from "@/lib/utils";
import type { ParsedExpense } from "@/lib/validations/parse";

const MAX_BATCH_FILE_SIZE = 5 * 1024 * 1024;
const MAX_BATCH_TRANSACTIONS = 50;
const ACCEPTED_FILE_TYPES =
  ".csv,.xlsx,.pdf,.jpg,.jpeg,.png,.webp,.gif,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/pdf,image/jpeg,image/png,image/webp,image/gif";

type BatchRow = ParsedExpense & {
  id: string;
  approved: boolean;
};

export function BatchTransactionImport() {
  const { language, t } = useI18n();
  const { currency } = useCurrency();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<BatchRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const fill = (key: TranslationKey, values: Record<string, number>) =>
    Object.entries(values).reduce(
      (text, [name, value]) => text.replace(`{${name}}`, String(value)),
      t(key),
    );

  const approvedCount = rows.filter((row) => row.approved).length;
  const reviewCount = rows.filter((row) => row.needsReview).length;

  const toggleRow = useCallback((id: string) => {
    setRows((current) =>
      current.map((row) =>
        row.id === id ? { ...row, approved: !row.approved } : row,
      ),
    );
  }, []);

  const validateFile = (file: File) => {
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (
      !["csv", "xlsx", "pdf", "jpg", "jpeg", "png", "webp", "gif"].includes(
        extension ?? "",
      )
    ) {
      return {
        title: t("batchUnsupportedTitle"),
        description: t("batchUnsupportedDesc"),
      };
    }
    if (file.size > MAX_BATCH_FILE_SIZE) {
      return {
        title: t("batchTooLargeTitle"),
        description: t("batchTooLargeDesc"),
      };
    }
    return null;
  };

  const handleFile = async (file: File) => {
    const validationError = validateFile(file);
    if (validationError) {
      setRows([]);
      setFileName(null);
      setError(validationError.description);
      toast.error(validationError.title, {
        description: validationError.description,
      });
      return;
    }

    setError(null);
    setNotice(null);
    playSound("tap");
    setIsParsing(true);
    setFileName(file.name);

    try {
      const { transactions: parsedRows, truncated } = await parseBatchFile(
        file,
        language,
      );
      if (parsedRows.length === 0) {
        setRows([]);
        setError(t("batchNoneError"));
        toast.error(t("batchNoneTitle"), {
          description: t("batchNoneDesc"),
        });
      } else if (parsedRows.length > MAX_BATCH_TRANSACTIONS) {
        setRows([]);
        setError(
          fill("batchTooManyError", {
            count: parsedRows.length,
            max: MAX_BATCH_TRANSACTIONS,
          }),
        );
        toast.error(t("batchTooManyTitle"), {
          description: fill("batchTooManyDesc", {
            max: MAX_BATCH_TRANSACTIONS,
          }),
        });
      } else {
        setRows(
          parsedRows.map((row, index) => ({
            ...row,
            id: `${file.name}-${index}-${row.transactionDate}-${row.amount}`,
            // An amount not found in the file waits for the user to check it.
            approved: !row.needsReview,
          })),
        );
        if (truncated) {
          setNotice(fill("batchTruncated", { count: parsedRows.length }));
        }
        playSound("done");
        toast.success(t("batchParsedTitle"), {
          description: fill("batchParsedDesc", { count: parsedRows.length }),
        });
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === "no_transactions") {
        setRows([]);
        setError(t("batchNoneError"));
        playSound("error");
        toast.error(t("batchNoneTitle"), { description: t("batchNoneDesc") });
        return;
      }
      if (err instanceof ApiError && err.code === "timeout") {
        setRows([]);
        setError(t("batchTimeout"));
        playSound("error");
        toast.error(t("batchParseFailTitle"), {
          description: t("batchTimeout"),
        });
        return;
      }
      if (err instanceof ApiError && err.redirect) {
        window.location.href = err.redirect;
        return;
      }
      const message =
        err instanceof ApiError && err.status >= 500
          ? t("batchParseFailFallback")
          : err instanceof Error
            ? err.message
            : t("batchParseFailFallback");
      console.error("[BatchTransactionImport] Parse error:", err);
      setError(message);
      playSound("error");
      toast.error(t("batchParseFailTitle"), {
        description: message,
      });
    } finally {
      setIsParsing(false);
    }
  };

  const columns = useMemo<ColumnDef<BatchRow>[]>(
    () => [
      {
        id: "approved",
        header: t("approve"),
        cell: ({ row }) => {
          const transaction = row.original;
          return (
            <Toggle
              type="button"
              pressed={transaction.approved}
              onPressedChange={() => toggleRow(transaction.id)}
              size="sm"
              className="w-24 data-[state=off]:border-destructive/40 data-[state=off]:bg-destructive/10 data-[state=off]:text-destructive"
              aria-label={`${t("approve")} ${transaction.description}`}
            >
              {transaction.approved ? (
                <Check className="h-4 w-4" />
              ) : (
                <X className="h-4 w-4" />
              )}
              {transaction.approved ? t("yes") : t("no")}
            </Toggle>
          );
        },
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
            {row.original.type === "income" ? t("income") : t("expense")}
          </span>
        ),
      },
      {
        accessorKey: "amount",
        header: t("amount"),
        cell: ({ row }) => (
          <span className="flex items-center gap-1.5 whitespace-nowrap font-mono">
            {formatCurrency(row.original.amount)}
            {row.original.needsReview && (
              <span
                className="inline-flex items-center gap-1 rounded-[3px] border border-warning/40 bg-warning/10 px-1.5 py-0.5 font-mono text-[0.65rem] uppercase tracking-[0.08em] text-warning"
                title={t("batchCheckAmount")}
              >
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                {t("batchCheckAmount")}
              </span>
            )}
          </span>
        ),
      },
      {
        accessorKey: "category",
        header: t("category"),
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {categoryLabel(row.original.category, t)}
          </span>
        ),
      },
      {
        accessorKey: "description",
        header: t("description"),
        cell: ({ row }) => (
          <span className="block min-w-48">{row.original.description}</span>
        ),
      },
      {
        accessorKey: "transactionDate",
        header: t("date"),
        cell: ({ row }) => (
          <span className="whitespace-nowrap font-mono">
            {row.original.transactionDate}
          </span>
        ),
      },
    ],
    [toggleRow, t],
  );

  const handleSaveApproved = async () => {
    const approvedRows = rows.filter((row) => row.approved);
    if (approvedRows.length === 0) return;

    setError(null);
    setIsSaving(true);
    try {
      for (const row of approvedRows) {
        const res = await fetch("/api/transactions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: row.type,
            amount: row.amount,
            currency,
            category: row.category,
            description: row.description,
            transactionDate: row.transactionDate,
            syncStatus: "synced",
          }),
        });
        if (!res.ok) throw new Error(t("batchSaveFailFallback"));
      }
      await queryClient.invalidateQueries({ queryKey: ["transactions"] });
      setRows([]);
      setFileName(null);
      setNotice(null);
      playSound("add");
      toast.success(t("batchImportedTitle"), {
        description: fill("batchImportedDesc", { count: approvedRows.length }),
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t("batchSaveRowsFallback");
      console.error("[BatchTransactionImport] Save error:", err);
      setError(message);
      playSound("error");
      toast.error(t("batchImportFailTitle"), {
        description: message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section
      id="batch-import"
      className="rounded-[4px] border border-border bg-card p-4 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <span className="font-mono text-[0.75rem] uppercase tracking-[0.12em] text-primary">
            {t("batchImport")}
          </span>
          <h2 className="mt-1 font-serif text-[1.7rem] leading-tight text-foreground sm:text-[2rem]">
            {t("batchFormats")}{" "}
            <span className="serif-accent">{t("batchReview")}</span>
          </h2>
          <p className="mt-2 max-w-xl font-sans text-sm leading-6 text-muted sm:text-base">
            {fill("batchHint", { count: MAX_BATCH_TRANSACTIONS })}
          </p>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isParsing || isSaving}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-[3px] bg-primary px-5 font-mono text-[0.8rem] uppercase tracking-[0.08em] text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-50 sm:w-auto"
        >
          {isParsing ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Upload className="h-5 w-5" />
          )}
          {isParsing ? t("parsing") : t("batchUpload")}
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_FILE_TYPES}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleFile(file);
          event.target.value = "";
        }}
      />

      {fileName && (
        <div className="mt-4 flex items-center gap-2 rounded-[3px] border border-border bg-background px-3 py-3 text-sm text-foreground">
          <FileSpreadsheet className="h-4 w-4 shrink-0 text-primary" />
          <span className="min-w-0 flex-1 truncate">{fileName}</span>
          {rows.length > 0 && (
            <span className="font-mono text-xs text-muted">
              {approvedCount}/{rows.length} {t("batchApprovedCount")}
            </span>
          )}
        </div>
      )}

      {error && (
        <p className="mt-3 rounded-[3px] border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {notice && (
        <p className="mt-3 rounded-[3px] border border-border bg-background px-3 py-2 text-sm text-muted">
          {notice}
        </p>
      )}

      {rows.length > 0 && reviewCount > 0 && (
        <p className="mt-3 flex items-start gap-2 rounded-[3px] border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-foreground">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-warning"
            aria-hidden="true"
          />
          {fill("batchNeedsReview", { count: reviewCount })}
        </p>
      )}

      {rows.length > 0 && (
        <>
          <DataTable
            columns={columns}
            data={rows}
            className="mt-5 min-w-full [&_table]:min-w-[760px]"
            emptyLabel={t("batchEmpty")}
          />

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={handleSaveApproved}
              disabled={isSaving || approvedCount === 0}
              className="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-[3px] bg-primary px-5 font-mono text-[0.8rem] uppercase tracking-[0.08em] text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Check className="h-5 w-5" />
              )}
              {t("batchSaveApproved")} ({approvedCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setRows([]);
                setFileName(null);
                setError(null);
                setNotice(null);
              }}
              disabled={isSaving}
              className="flex min-h-14 items-center justify-center gap-2 rounded-[3px] border border-border px-5 font-mono text-[0.8rem] uppercase tracking-[0.08em] text-muted transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
            >
              <XCircle className="h-5 w-5" />
              {t("batchClear")}
            </button>
          </div>

          <p className="mt-3 text-sm text-muted">
            {t("batchApprovedTotal")}:{" "}
            {formatCurrency(
              rows
                .filter((row) => row.approved)
                .reduce((sum, row) => sum + row.amount, 0),
            )}
          </p>
        </>
      )}
    </section>
  );
}
