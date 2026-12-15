"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";
import { TransactionFields } from "@/components/forms/TransactionFields";
import { useUpdateTransaction } from "@/hooks/use-transactions";
import { playSound } from "@/lib/sound";
import { useI18n } from "@/lib/i18n";
import { toEditDraft } from "@/lib/transaction-helpers";
import type { Transaction } from "@/types";

/**
 * Edit one transaction: a sheet from the bottom on phones, where thumbs
 * reach, and a centred box on larger screens.
 */
export function EditTransactionSheet({
  transaction,
  onClose,
}: {
  transaction: Transaction;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const updateTransaction = useUpdateTransaction();
  const [draft, setDraft] = useState(() => toEditDraft(transaction));
  const [error, setError] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Not an input: that would pop the keyboard over the form at once.
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // An open dropdown takes Escape first.
      if (event.key === "Escape" && !event.defaultPrevented) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!(draft.amount > 0)) {
      setError(t("amountRequired"));
      return;
    }
    playSound("add");
    updateTransaction.mutate({
      id: transaction.id,
      // "" rather than nothing, so clearing the note really clears it.
      payload: { ...draft, description: draft.description.trim() },
    });
    onClose();
  };

  return createPortal(
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[45] flex items-end justify-center sm:items-center sm:p-4"
    >
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-transaction-title"
        className="step-in relative max-h-[92svh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl border border-border bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:rounded-2xl sm:pb-4"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 id="edit-transaction-title" className="eyebrow">
            {t("editTransaction")}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t("cancel")}
            className="flex h-11 w-11 cursor-pointer touch-manipulation items-center justify-center rounded-[3px] border border-border text-muted"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <TransactionFields
          value={draft}
          onChange={(next) => {
            setDraft({ ...draft, ...next });
            setError(null);
          }}
          idPrefix="edit"
          currencyLocked
        />
        {error && (
          <p className="mt-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="mt-4 flex min-h-12 w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-[3px] bg-primary px-4 font-mono text-[0.8rem] uppercase tracking-[0.08em] text-primary-foreground"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          {t("save")}
        </button>
      </form>
    </div>,
    document.body,
  );
}
