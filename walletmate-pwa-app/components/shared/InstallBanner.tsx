"use client";

import { useState, useSyncExternalStore } from "react";
import { Download, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import {
  getInstallState,
  promptInstall,
  subscribeInstall,
  type InstallState,
} from "@/lib/pwa";
import { createStoredChoice } from "@/lib/stored-choice";

const useDismissed = createStoredChoice(
  "walletmate-install-banner",
  ["shown", "dismissed"] as const,
  "shown",
);

export function InstallBanner() {
  const { t } = useI18n();
  const [dismissed, setDismissed] = useDismissed();
  const [showSteps, setShowSteps] = useState(false);
  // The server cannot know, so it renders nothing.
  const state = useSyncExternalStore<InstallState>(
    subscribeInstall,
    getInstallState,
    () => "installed",
  );

  if (state === "installed" || dismissed === "dismissed") return null;

  return (
    <div className="border-b border-primary bg-accent-dim/50 px-4 py-2 text-sm">
      <div className="mx-auto flex max-w-[940px] items-center gap-3">
        <p className="flex-1">{t("installPrompt")}</p>
        <button
          type="button"
          onClick={() =>
            state === "native"
              ? void promptInstall()
              : setShowSteps((open) => !open)
          }
          aria-expanded={state === "native" ? undefined : showSteps}
          className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-[3px] bg-primary px-4 font-mono text-[0.75rem] font-medium uppercase tracking-[0.08em] text-primary-foreground hover:opacity-85"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          {t("installApp")}
        </button>
        <button
          type="button"
          onClick={() => setDismissed("dismissed")}
          aria-label={t("installDismiss")}
          className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center text-primary"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      {showSteps && state !== "native" && (
        <p
          role="status"
          className="mx-auto mt-3 max-w-[940px] py-1 text-primary"
        >
          {t(state === "ios" ? "installStepsIos" : "installStepsManual")}
        </p>
      )}
    </div>
  );
}
