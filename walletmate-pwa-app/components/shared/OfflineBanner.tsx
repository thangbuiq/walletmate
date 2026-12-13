"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CloudUpload, WifiOff } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import {
  getPendingCount,
  refreshPendingCount,
  subscribeQueue,
} from "@/lib/offline/queue";

export function OfflineBanner() {
  const { t } = useI18n();
  const [online, setOnline] = useState(true);
  const pending = useSyncExternalStore(
    subscribeQueue,
    getPendingCount,
    () => 0,
  );

  useEffect(() => {
    const updateStatus = () => setOnline(navigator.onLine);
    updateStatus();
    void refreshPendingCount();
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);
    return () => {
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
    };
  }, []);

  if (online && pending === 0) return null;

  const Icon = online ? CloudUpload : WifiOff;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 border-b border-primary bg-accent-dim/50 px-4 py-2 font-mono text-[0.75rem] uppercase tracking-[0.1em] text-primary"
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {online ? t("syncing") : t("offlineMode")}
      {pending > 0 && (
        <span>
          {"· "}
          {pending} {t("pendingChanges")}
        </span>
      )}
    </div>
  );
}
