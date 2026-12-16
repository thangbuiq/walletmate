"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "next-themes";
import { useState } from "react";
import { I18nProvider } from "@/lib/i18n";
import { SmoothScrollProvider } from "@/components/smooth-scroll-provider";
import { ApiWakeGate } from "@/components/shared/ApiWakeGate";
import { PwaZoomLock } from "@/components/shared/PwaZoomLock";
import { ConfirmDialogProvider } from "@/components/ui/confirm-dialog";
import { Toaster } from "@/components/ui/sonner";
import { useOfflineSync } from "@/hooks/use-transactions";

function OfflineSync() {
  useOfflineSync();
  return null;
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Mutations update the cache directly, so a short fresh window avoids
        // re-downloading the full list on every focus and page change.
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        retry: 1,
      },
    },
  });
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <SessionProvider>
        <I18nProvider>
          <QueryClientProvider client={queryClient}>
            <OfflineSync />
            <PwaZoomLock />
            <ConfirmDialogProvider>
              <ApiWakeGate>
                <SmoothScrollProvider>{children}</SmoothScrollProvider>
              </ApiWakeGate>
              <Toaster />
            </ConfirmDialogProvider>
          </QueryClientProvider>
        </I18nProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
