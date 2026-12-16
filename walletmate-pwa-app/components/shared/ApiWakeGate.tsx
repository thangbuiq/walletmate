"use client";

import { useEffect, useRef, useState } from "react";
import { wakeApi } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

/** The app opens anyway after this, so a down API never locks anyone out. */
const MAX_WAIT_MS = 8_000;
/** A warm API answers fast: only then say what we are waiting for. */
const SHOW_CAPTION_AFTER_MS = 1_200;
const RETRY_EVERY_MS = 700;

type Phase = "waking" | "leaving" | "ready";

/**
 * On launch, shows a splash while the serverless AI API wakes up, so the
 * first smart input does not pay the cold start. The page renders underneath
 * (its data loads meanwhile) and is revealed when the API answers, after
 * MAX_WAIT_MS at most, or at once when offline.
 */
export function ApiWakeGate({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const [phase, setPhase] = useState<Phase>("waking");
  const [showCaption, setShowCaption] = useState(false);
  const done = useRef(false);

  useEffect(() => {
    const finish = () => {
      if (done.current) return;
      done.current = true;
      setPhase("leaving");
      setTimeout(() => setPhase("ready"), 250);
    };

    if (!navigator.onLine) {
      finish();
      return;
    }

    const cap = setTimeout(finish, MAX_WAIT_MS);
    const caption = setTimeout(
      () => setShowCaption(true),
      SHOW_CAPTION_AFTER_MS,
    );
    let stopped = false;

    void (async () => {
      while (!stopped && !done.current) {
        if (await wakeApi()) {
          finish();
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, RETRY_EVERY_MS));
      }
    })();

    return () => {
      stopped = true;
      clearTimeout(cap);
      clearTimeout(caption);
    };
  }, []);

  return (
    <>
      <div inert={phase !== "ready"}>{children}</div>
      {phase !== "ready" && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-background ${
            phase === "leaving" ? "wake-splash-out" : ""
          }`}
        >
          <span
            className="text-[2rem] leading-none tracking-[0.08em] text-foreground"
            style={{ fontFamily: "var(--dot-font)" }}
          >
            walletmate
          </span>
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="wake-dot h-1.5 w-1.5 rounded-full bg-primary" />
            <span className="wake-dot h-1.5 w-1.5 rounded-full bg-primary" />
            <span className="wake-dot h-1.5 w-1.5 rounded-full bg-primary" />
          </span>
          <span
            className={`font-mono text-[0.65rem] uppercase tracking-[0.18em] text-muted transition-opacity duration-300 ${
              showCaption ? "opacity-100" : "opacity-0"
            }`}
          >
            {t("wakingUp")}
          </span>
        </div>
      )}
    </>
  );
}
