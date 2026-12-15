"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Camera, Check, ImageIcon, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import {
  TransactionFields,
  type TransactionDraft,
} from "@/components/forms/TransactionFields";
import { useBurst } from "@/hooks/use-burst";
import { useCreateTransaction } from "@/hooks/use-transactions";
import { parseImage, parseText } from "@/lib/api";
import { normalizeCategory } from "@/lib/categories";
import { downscaleImage } from "@/lib/image";
import { useI18n } from "@/lib/i18n";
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
  const [draft, setDraft] = useState<TransactionDraft | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  // One AI call at a time; repeated text is answered from the cache.
  const parseMutation = useMutation({
    networkMode: "always",
    mutationFn: async (): Promise<ParsedExpense> => {
      if (selectedImage) {
        const upload = await downscaleImage(selectedImage);
        if (upload.size > MAX_FILE_SIZE) throw new Error(t("fileTooLarge"));
        return parseImage(upload);
      }
      const key = parseCacheKey(text, language);
      const cached = getCachedParse(key);
      if (cached) return cached;
      const parsed = await parseText(text.trim(), language);
      setCachedParse(key, parsed);
      return parsed;
    },
    onSuccess: (data) => {
      playSound("done");
      setDraft({
        ...data,
        category: normalizeCategory(data.category, data.type),
      });
    },
    onError: (err) => {
      const message = friendlyError(err, t("parseError"));
      playSound("error");
      setError(message);
      toast.error(t("parseFailed"), { description: message });
    },
  });

  const resetInput = useCallback(() => {
    setText("");
    setDraft(null);
    setSelectedImage(null);
    setError(null);
  }, []);

  const handleReject = useCallback(() => {
    playSound("remove");
    setDraft(null);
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

  const handleApprove = () => {
    if (!draft) return;
    if (!(draft.amount > 0)) {
      playSound("error");
      setError(t("amountRequired"));
      return;
    }
    playSound("add");
    ring();
    // Optimistic save: the row appears at once (or is queued offline).
    createTransaction.mutate({
      ...draft,
      description: draft.description.trim() || undefined,
    });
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

  useEffect(() => {
    if (!draft) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleReject();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [draft, handleReject]);

  const isParsing = parseMutation.isPending;
  const isBusy = isParsing;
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
                onChange={(e) => {
                  setText(e.target.value);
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

      <p className="sr-only" aria-live="polite">
        {isParsing ? t("parsing") : draft ? t("previewTitle") : ""}
      </p>

      {isParsing && (
        <div
          className="mt-3 space-y-3 rounded-[4px] border border-border bg-card p-4"
          aria-hidden="true"
        >
          <div className="skeleton h-3 w-1/3" />
          <div className="skeleton h-9 w-full" />
          <div className="skeleton h-9 w-2/3" />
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

      {draft && !isParsing && (
        <div className="relative z-30 mt-3 w-full rounded-[4px] border border-border bg-card p-4 shadow-lg sat-pop sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.15em] text-foreground">
              {t("previewTitle")}
            </p>
          </div>

          <div className="rounded-[3px] border border-border bg-background p-3 sm:p-4">
            <TransactionFields
              value={draft}
              onChange={(next) => {
                setDraft(next);
                if (error) setError(null);
              }}
              idPrefix="review"
            />
          </div>

          <div className="mt-4 flex flex-col gap-2 min-[430px]:flex-row">
            <button
              type="button"
              onClick={handleApprove}
              className="key-press flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[3px] bg-primary px-4 font-mono text-[0.8rem] uppercase tracking-[0.08em] text-primary-foreground transition-opacity hover:opacity-85"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              {t("approve")}
            </button>
            <button
              type="button"
              onClick={handleReject}
              className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[3px] border border-border px-5 font-mono text-[0.8rem] uppercase tracking-[0.08em] text-muted transition-colors hover:border-primary hover:text-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              {t("reject")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** The API client packs `{message, redirect}` as JSON; show just the message. */
function friendlyError(err: unknown, fallback: string): string {
  // Network failures carry raw browser text ("Failed to fetch"): hide it.
  if (err instanceof TypeError) return fallback;
  if (err instanceof DOMException) return fallback;
  const message = err instanceof Error ? err.message : "";
  if (message.startsWith("Network error")) return fallback;
  try {
    const parsed = JSON.parse(message) as { message?: string };
    return parsed.message || fallback;
  } catch {
    return message || fallback;
  }
}
