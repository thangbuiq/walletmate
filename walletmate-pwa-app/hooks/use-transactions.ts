"use client";

import { useCallback, useEffect } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useCurrency, useI18n } from "@/lib/i18n";
import { toDisplayCurrency } from "@/lib/money";
import { summarizeSaves, type SaveOutcome } from "@/lib/review";
import {
  applyQueuedOps,
  isLocalId,
  newLocalId,
  toLocalTransaction,
} from "@/lib/offline/ops";
import {
  enqueue,
  listQueued,
  syncQueuedTransactions,
} from "@/lib/offline/queue";
import type { Transaction } from "@/types";
import type { TransactionInput } from "@/lib/validations/transactions";

const KEY = ["transactions"] as const;

/** Thrown when the request never reached the server. */
class OfflineError extends Error {}

async function send(url: string, init: RequestInit): Promise<Response> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    throw new OfflineError("offline");
  }
  try {
    return await fetch(url, init);
  } catch {
    throw new OfflineError("network");
  }
}

function snapshot(queryClient: QueryClient) {
  return queryClient.getQueryData<Transaction[]>(KEY);
}

async function setOptimistic(
  queryClient: QueryClient,
  update: (list: Transaction[]) => Transaction[],
) {
  await queryClient.cancelQueries({ queryKey: KEY });
  const previous = snapshot(queryClient);
  queryClient.setQueryData<Transaction[]>(KEY, (old = []) => update(old));
  return { previous };
}

export function useTransactions() {
  const { currency } = useCurrency();
  // Totals and charts work in one currency: convert each record with the
  // rate saved for its own date. The entered amount stays in originalAmount.
  const select = useCallback(
    (list: Transaction[]) => toDisplayCurrency(list, currency),
    [currency],
  );
  return useQuery({
    select,
    queryKey: KEY,
    // Run even when offline: the service worker may serve a cached list.
    networkMode: "offlineFirst",
    queryFn: async () => {
      const res = await fetch("/api/transactions");
      if (!res.ok) {
        throw new Error("Failed to load transactions");
      }
      const server = (await res.json()) as Transaction[];
      return applyQueuedOps(server, await listQueued());
    },
  });
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();
  const { t } = useI18n();
  const { currency } = useCurrency();

  const mutation = useMutation({
    networkMode: "always",
    mutationFn: async ({
      clientId,
      payload,
    }: {
      clientId: string;
      payload: TransactionInput;
      /** Part of a batch: the batch shows one toast for all of its items. */
      silent?: boolean;
    }) => {
      try {
        const res = await send("/api/transactions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(t("saveFailed"));
        const saved = (await res.json()) as Transaction;
        // Swap the optimistic row for the real one so edits target its id.
        queryClient.setQueryData<Transaction[]>(KEY, (old = []) =>
          old.map((item) => (item.id === clientId ? saved : item)),
        );
        return { queued: false };
      } catch (error) {
        if (!(error instanceof OfflineError)) throw error;
        await enqueue({ kind: "create", clientId, payload });
        return { queued: true };
      }
    },
    onMutate: ({ clientId, payload }) =>
      setOptimistic(queryClient, (list) => [
        toLocalTransaction(clientId, payload),
        ...list,
      ]),
    onSuccess: ({ queued }, { silent }) => {
      if (silent) {
        if (!queued) queryClient.invalidateQueries({ queryKey: KEY });
        return;
      }
      if (queued) {
        toast.success(t("savedOffline"), {
          description: t("savedOfflineDescription"),
        });
        return;
      }
      toast.success(t("transactionSaved"));
      queryClient.invalidateQueries({ queryKey: KEY });
    },
    onError: (error, { clientId, silent }) => {
      // Remove only this row: other optimistic rows (a batch) must stay.
      queryClient.setQueryData<Transaction[]>(KEY, (old = []) =>
        old.filter((item) => item.id !== clientId),
      );
      if (silent) return;
      toast.error(t("saveFailed"), {
        description: error instanceof Error ? error.message : undefined,
      });
    },
  });

  // New entries use the picked currency, or the user's default.
  const mutate = useCallback(
    (payload: TransactionInput) =>
      mutation.mutate({
        clientId: newLocalId(),
        payload: { ...payload, currency: payload.currency ?? currency },
      }),
    [mutation, currency],
  );
  const mutateAsync = useCallback(
    (payload: TransactionInput) =>
      mutation.mutateAsync({
        clientId: newLocalId(),
        payload: { ...payload, currency: payload.currency ?? currency },
      }),
    [mutation, currency],
  );

  /**
   * Save several drafts at once (smart input with more than one item). Every
   * row appears at once; one toast reports the result instead of one each.
   */
  const mutateMany = useCallback(
    async (payloads: TransactionInput[]) => {
      const outcomes: SaveOutcome[] = await Promise.all(
        payloads.map((payload) =>
          mutation
            .mutateAsync({
              clientId: newLocalId(),
              payload: { ...payload, currency: payload.currency ?? currency },
              silent: true,
            })
            .catch((error: unknown) =>
              error instanceof Error ? error : new Error(String(error)),
            ),
        ),
      );
      const summary = summarizeSaves(outcomes);
      const fill = (text: string) =>
        text
          .replace("{count}", String(summary.total))
          .replace("{failed}", String(summary.failed));
      if (summary.failed > 0) {
        toast.error(fill(t("saveSomeFailed")));
      } else if (summary.queued > 0) {
        toast.success(fill(t("savedOfflineMany")), {
          description: t("savedOfflineDescription"),
        });
      } else {
        toast.success(fill(t("savedMany")));
      }
      return summary;
    },
    [mutation, currency, t],
  );

  return { ...mutation, mutate, mutateAsync, mutateMany };
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  const { t } = useI18n();

  return useMutation({
    networkMode: "always",
    mutationFn: async (id: string) => {
      // Rows created offline only exist in the queue.
      if (isLocalId(id)) {
        await enqueue({ kind: "delete", targetId: id });
        return { queued: true };
      }
      try {
        const res = await send(`/api/transactions/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error(t("deleteFailed"));
        return { queued: false };
      } catch (error) {
        if (!(error instanceof OfflineError)) throw error;
        await enqueue({ kind: "delete", targetId: id });
        return { queued: true };
      }
    },
    onMutate: (id) =>
      setOptimistic(queryClient, (list) =>
        list.filter((item) => item.id !== id),
      ),
    onSuccess: ({ queued }) => {
      toast.success(t("transactionDeleted"));
      if (!queued) queryClient.invalidateQueries({ queryKey: KEY });
    },
    onError: (error, _id, context) => {
      queryClient.setQueryData(KEY, context?.previous);
      toast.error(t("deleteFailed"), {
        description: error instanceof Error ? error.message : undefined,
      });
    },
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();
  const { t } = useI18n();

  return useMutation({
    networkMode: "always",
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: TransactionInput;
    }) => {
      if (isLocalId(id)) {
        await enqueue({ kind: "update", targetId: id, payload });
        return { queued: true };
      }
      try {
        const res = await send(`/api/transactions/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(t("updateFailed"));
        return { queued: false };
      } catch (error) {
        if (!(error instanceof OfflineError)) throw error;
        await enqueue({ kind: "update", targetId: id, payload });
        return { queued: true };
      }
    },
    onMutate: ({ id, payload }) =>
      setOptimistic(queryClient, (list) =>
        list.map((item) =>
          item.id === id ? toLocalTransaction(id, payload, item) : item,
        ),
      ),
    onSuccess: ({ queued }) => {
      toast.success(t("transactionUpdated"));
      if (!queued) queryClient.invalidateQueries({ queryKey: KEY });
    },
    onError: (error, _vars, context) => {
      queryClient.setQueryData(KEY, context?.previous);
      toast.error(t("updateFailed"), {
        description: error instanceof Error ? error.message : undefined,
      });
    },
  });
}

/** Push queued offline changes on load and whenever the device reconnects. */
export function useOfflineSync() {
  const queryClient = useQueryClient();
  const { t } = useI18n();

  useEffect(() => {
    const run = async () => {
      const handled = await syncQueuedTransactions();
      if (handled > 0) {
        await queryClient.invalidateQueries({ queryKey: KEY });
        toast.success(t("syncComplete"));
      }
    };
    void run();
    window.addEventListener("online", run);
    return () => window.removeEventListener("online", run);
  }, [queryClient, t]);
}
