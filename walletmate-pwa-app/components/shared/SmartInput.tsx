"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Camera, Check, ImageIcon, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import type { TransactionDraft } from "@/components/forms/TransactionFields";
import {
  DraftReview,
  isSavable,
  type ReviewItem,
} from "@/components/shared/DraftReview";
import { ParseProgress } from "@/components/shared/ParseProgress";
import { useBurst } from "@/hooks/use-burst";
import { useCreateTransaction } from "@/hooks/use-transactions";
import { ApiError, MAX_NOTE_LENGTH, parseImage, parseText } from "@/lib/api";
import { normalizeCategory } from "@/lib/categories";
import { downscaleImage } from "@/lib/image";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { playSound } from "@/lib/sound";
import {
  getCachedParse,
  parseCacheKey,
  setCachedParse,
} from "@/lib/parse-cache";
import { cn } from "@/lib/utils";
import type { ParsedExpense } from "@/lib/validations/parse";

const MAX_FILE_SIZE = 4 * 1024 * 1024; // matches the API limit
const MAX_SOURCE_FILE_SIZE = 20 * 1024 * 1024; // before downscaling

let nextKey = 0;

export function SmartInput({
  onUseManual,
}: {
  /** Offered when the AI fails, so the user is never stuck. */
  onUseManual?: () => void;
}) {
  const { t, language } = useI18n();
  const createTransaction = useCreateTransaction();
  const [ringing, ring] = useBurst();

  const [text, setText] = useState("");
  const [drafts, setDrafts] = useState<ReviewItem[]>([]);
  // In a list of several drafts, the one open for editing.
  const [expandedKey, setExpandedKey] = useState<number | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Set when the AI was busy and the API's quick rules read the note instead.
  const [fromRules, setFromRules] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  // One AI call at a time; repeated text is answered from the cache.
  const parseMutation = useMutation({
    networkMode: "always",
    mutationFn: async (): Promise<{
      items: ParsedExpense[];
      fromRules: boolean;
    }> => {
      if (selectedImage) {
        const upload = await downscaleImage(selectedImage);
        if (upload.size > MAX_FILE_SIZE) throw new Error(t("fileTooLarge"));
        return { items: await parseImage(upload, language), fromRules: false };
      }
      const key = parseCacheKey(text, language);
      const cached = getCachedParse(key);
      if (cached) return { items: cached, fromRules: false };
      const result = await parseText(text.trim(), language);
      const fromRules = result.source === "rules";
      // Only AI answers are kept: a fallback guess should be retried later.
      if (!fromRules) setCachedParse(key, result.transactions);
      return { items: result.transactions, fromRules };
    },
    onSuccess: ({ items: data, fromRules }) => {
      playSound("done");
      setFromRules(fromRules);
      setExpandedKey(null);
      setDrafts(
        data.map((item) => ({
          key: nextKey++,
          flagged: item.needsReview === true,
          draft: {
            type: item.type,
            amount: item.amount,
            category: normalizeCategory(item.category, item.type),
            description: item.description,
            transactionDate: item.transactionDate,
          },
        })),
      );
    },
    onError: (err) => {
      const message = friendlyError(err, t("parseError"), t);
      playSound("error");
      setError(message);
      toast.error(t("parseFailed"), { description: message });
    },
  });

  const resetInput = useCallback(() => {
    setText("");
    setDrafts([]);
    setExpandedKey(null);
    setFromRules(false);
    setSelectedImage(null);
    setError(null);
  }, []);

  const handleReject = useCallback(() => {
    playSound("remove");
    setDrafts([]);
    inputRef.current?.focus();
  }, []);

  const selectImage = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) {
        setError(t("invalidFileType"));
        return;
      }
      if (file.size > MAX_SOURCE_FILE_SIZE) {
        setError(t("fileTooLarge"));
        return;
      }
      setError(null);
      setSelectedImage(file);
    },
    [t],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parseMutation.isPending) return;
    if (!text.trim() && !selectedImage) return;
    if (selectedImage && selectedImage.size > MAX_SOURCE_FILE_SIZE) return;
    setError(null);
    // Also unlocks audio, so the sound when the AI finishes can play.
    playSound("tap");
    parseMutation.mutate();
  };

  const removeDraft = (key: number) => {
    playSound("remove");
    setDrafts((current) => current.filter((item) => item.key !== key));
  };

  const updateDraft = (key: number, draft: TransactionDraft) => {
    // An edit is the user's own check: the "check this" flag can go.
    setDrafts((current) =>
      current.map((item) =>
        item.key === key ? { key, draft, flagged: false } : item,
      ),
    );
    if (error) setError(null);
  };

  const handleApprove = () => {
    if (drafts.length === 0) return;
    const missing = drafts.find((item) => !isSavable(item));
    if (missing) {
      playSound("error");
      setError(t("amountRequired"));
      // Open the row that needs an amount, so it is clear which one.
      setExpandedKey(missing.key);
      return;
    }
    playSound("add");
    ring();
    // Optimistic save: rows appear at once (or are queued offline).
    const payloads = drafts.map(({ draft }) => ({
      ...draft,
      description: draft.description.trim() || undefined,
    }));
    if (payloads.length === 1) {
      createTransaction.mutate(payloads[0]);
    } else {
      // One toast for the whole batch.
      void createTransaction.mutateMany(payloads);
    }
    resetInput();
    inputRef.current?.focus();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) selectImage(file);
    // Allow picking the same file again.
    e.target.value = "";
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    for (const item of e.clipboardData?.items ?? []) {
      if (item.type.startsWith("image/")) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) selectImage(file);
        return;
      }
    }
  };

  const hasDrafts = drafts.length > 0;

  useEffect(() => {
    if (!hasDrafts) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleReject();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasDrafts, handleReject]);

  const isParsing = parseMutation.isPending;
  const isBusy = isParsing;
  // Show a counter only near the limit, so short notes stay uncluttered.
  const nearLimit = text.length >= MAX_NOTE_LENGTH * 0.8;
  const canSubmit = (text.trim() !== "" || selectedImage !== null) && !isBusy;

  return (
    <div className="relative" onPaste={handlePaste}>
      <form onSubmit={handleSubmit} aria-busy={isParsing}>
        <div
          data-segmented
          className={cn(
            "flex items-center gap-2 overflow-hidden rounded-[4px] border border-border bg-card p-2 transition-colors focus-within:border-primary",
            ringing && "sat-ring",
          )}
        >
          {selectedImage ? (
            <div className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-[3px] border border-primary/30 bg-primary/5 pl-3">
              <ImageIcon
                className="h-4 w-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span className="truncate font-mono text-[0.7rem] uppercase tracking-[0.1em] text-primary">
                {t("imageAttached")}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedImage(null);
                  setError(null);
                }}
                disabled={isParsing}
                className="ml-auto flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[3px] text-muted transition-colors hover:bg-destructive/10 hover:text-destructive"
                aria-label={t("removeImage")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                disabled={isBusy}
                className="flex h-11 w-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-[3px] border border-primary/40 bg-primary/10 text-primary transition-colors hover:bg-primary/20 active:bg-primary/25 disabled:opacity-50"
                aria-label={t("uploadButtonAria")}
                title={t("uploadButtonAria")}
              >
                <Camera className="h-5 w-5" aria-hidden="true" />
              </button>
              <label htmlFor="smart-input" className="sr-only">
                {t("smartInputLabel")}
              </label>
              <input
                id="smart-input"
                ref={inputRef}
                type="text"
                enterKeyHint="send"
                autoComplete="off"
                value={text}
                maxLength={MAX_NOTE_LENGTH}
                aria-describedby={nearLimit ? "smart-input-count" : undefined}
                onChange={(e) => {
                  // maxLength stops typing; slice also covers paste and IME.
                  setText(e.target.value.slice(0, MAX_NOTE_LENGTH));
                  if (error) setError(null);
                }}
                placeholder={t("smartInputPlaceholder")}
                className="min-h-11 min-w-0 flex-1 bg-transparent px-1 py-3 font-sans text-foreground placeholder:text-muted focus:outline-none"
                disabled={isBusy}
              />
            </>
          )}

          <input
            ref={uploadInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
            aria-hidden="true"
            tabIndex={-1}
          />

          <button
            type="submit"
            disabled={!canSubmit}
            className="key-press flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[3px] bg-primary text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-50"
            aria-label={t("send")}
          >
            {isParsing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
          </button>
        </div>
      </form>

      {nearLimit && !selectedImage && (
        <p
          id="smart-input-count"
          className={`mt-1 text-right font-mono text-[11px] tabular-nums ${
            text.length >= MAX_NOTE_LENGTH ? "text-destructive" : "text-muted"
          }`}
        >
          {text.length}/{MAX_NOTE_LENGTH}
        </p>
      )}

      <p className="sr-only" aria-live="polite">
        {isParsing ? t("parsing") : hasDrafts ? t("previewTitle") : ""}
      </p>

      {isParsing && (
        <div className="mt-3 space-y-3 rounded-[4px] border border-border bg-card p-4">
          <ParseProgress kind={selectedImage ? "image" : "text"} />
          <div className="skeleton h-9 w-full" aria-hidden="true" />
          <div className="skeleton h-9 w-2/3" aria-hidden="true" />
        </div>
      )}

      {error && (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {error}
          {onUseManual && parseMutation.isError && (
            <>
              {" "}
              <button
                type="button"
                onClick={onUseManual}
                className="cursor-pointer font-medium underline underline-offset-4"
              >
                {t("switchToManual")}
              </button>
            </>
          )}
        </p>
      )}

      {hasDrafts && !isParsing && (
        <DraftReview
          items={drafts}
          fromRules={fromRules}
          expandedKey={expandedKey}
          onExpand={setExpandedKey}
          onChange={updateDraft}
          onRemove={removeDraft}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}
    </div>
  );
}

const NOT_TRANSACTION_MESSAGES: Record<string, TranslationKey> = {
  not_transaction_text: "notTransactionText",
  not_transaction_image: "notTransactionImage",
};

/** A short, translated message for the user; raw browser errors stay hidden. */
function friendlyError(
  err: unknown,
  fallback: string,
  t: (key: TranslationKey) => string,
): string {
  if (err instanceof ApiError) {
    const key = err.code ? NOT_TRANSACTION_MESSAGES[err.code] : undefined;
    if (key) return t(key);
    if (err.status >= 500) return fallback;
    return err.message || fallback;
  }
  // Network failures carry raw browser text ("Failed to fetch"): hide it.
  if (err instanceof TypeError) return fallback;
  if (err instanceof DOMException) return fallback;
  const message = err instanceof Error ? err.message : "";
  if (message.startsWith("Network error")) return fallback;
  return message || fallback;
}
