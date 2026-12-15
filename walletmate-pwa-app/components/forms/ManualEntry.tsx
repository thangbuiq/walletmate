"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import {
  TransactionFields,
  todayIso,
  type TransactionDraft,
} from "@/components/forms/TransactionFields";
import { useBurst } from "@/hooks/use-burst";
import { useCreateTransaction } from "@/hooks/use-transactions";
import { DEFAULT_CATEGORY } from "@/lib/categories";
import { useI18n } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import { cn } from "@/lib/utils";

function emptyDraft(previous?: TransactionDraft): TransactionDraft {
  return {
    type: previous?.type ?? "expense",
    amount: 0,
    // Keep the unit too: a run of entries is usually in one currency.
    currency: previous?.currency,
    // Keep category and date: people often log several similar entries.
    category: previous?.category ?? DEFAULT_CATEGORY,
    description: "",
    transactionDate: previous?.transactionDate ?? todayIso(),
  };
}

/** Plain form for people who prefer typing the numbers themselves. */
export function ManualEntry({ autoFocus = false }: { autoFocus?: boolean }) {
  const { t } = useI18n();
  const createTransaction = useCreateTransaction();
  const [added, celebrate] = useBurst();
  const [draft, setDraft] = useState<TransactionDraft>(() => emptyDraft());
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!(draft.amount > 0)) {
      playSound("error");
      setError(t("amountRequired"));
      return;
    }
    setError(null);
    playSound("add");
    celebrate();
    // Optimistic: the row shows up at once, so the form is ready right away.
    createTransaction.mutate({
      ...draft,
      description: draft.description.trim() || undefined,
    });
    setDraft(emptyDraft(draft));
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "rounded-[4px] border border-border bg-card p-4 sm:p-5",
        added && "sat-ring",
      )}
      aria-label={t("manualMode")}
    >
      <TransactionFields
        value={draft}
        onChange={(next) => {
          setDraft(next);
          if (error) setError(null);
        }}
        idPrefix="manual"
        autoFocusAmount={autoFocus}
      />
      {error && (
        <p className="mt-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        className="key-press mt-4 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[3px] bg-primary px-4 font-mono text-[0.8rem] uppercase tracking-[0.08em] text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-50"
      >
        <Check
          className={cn("h-4 w-4", added && "sat-check")}
          aria-hidden="true"
        />
        {t("addTransaction")}
      </button>
    </form>
  );
}
