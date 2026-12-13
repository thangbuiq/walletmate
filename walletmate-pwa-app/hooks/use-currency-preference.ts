"use client";

import { useCallback, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrency } from "@/lib/i18n";
import type { UserSettings } from "@/lib/user-settings";
import type { CurrencyCode } from "@/types";

const KEY = ["settings"] as const;

/**
 * The user's default currency: saved on the account, mirrored in
 * localStorage so it is there instantly and offline.
 */
export function useCurrencyPreference() {
  const { currency, setCurrency } = useCurrency();
  const queryClient = useQueryClient();

  const settings = useQuery({
    queryKey: KEY,
    staleTime: Infinity,
    queryFn: async () => {
      const res = await fetch("/api/settings");
      if (!res.ok) throw new Error("Failed to load settings");
      return (await res.json()) as UserSettings;
    },
  });

  const save = useMutation({
    mutationFn: async (next: CurrencyCode) => {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency: next }),
      });
      if (!res.ok) throw new Error("Failed to save currency");
      return (await res.json()) as UserSettings;
    },
    onMutate: (next) => {
      setCurrency(next);
      queryClient.setQueryData<UserSettings>(KEY, {
        currency: next,
        currencyConfirmed: true,
      });
    },
  });

  const choose = useCallback((next: CurrencyCode) => save.mutate(next), [save]);

  return {
    currency,
    choose,
    /** True on an account that has never picked a currency. */
    needsChoice: settings.data ? !settings.data.currencyConfirmed : false,
    serverCurrency: settings.data?.currencyConfirmed
      ? settings.data.currency
      : undefined,
  };
}

/** Bring this device in line with the account's currency (other devices). */
export function useSyncCurrencyPreference() {
  const { serverCurrency } = useCurrencyPreference();
  const { currency, setCurrency } = useCurrency();
  useEffect(() => {
    if (serverCurrency && serverCurrency !== currency) {
      setCurrency(serverCurrency);
    }
    // Only when the account value arrives or changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverCurrency]);
}
