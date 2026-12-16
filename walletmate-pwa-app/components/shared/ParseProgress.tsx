"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";

/** How fast the bar moves: most answers land within about this many seconds. */
const PACE_SECONDS = { text: 3, image: 6 } as const;

/**
 * A hairline progress bar and a short status line for the AI parse. The bar
 * eases towards 92% (it never claims to be done before the answer arrives),
 * and the words change as the wait gets longer.
 */
export function ParseProgress({ kind }: { kind: "text" | "image" }) {
  const { t } = useI18n();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const started = performance.now();
    const timer = setInterval(
      () => setElapsed((performance.now() - started) / 1000),
      200,
    );
    return () => clearInterval(timer);
  }, []);

  const progress = 0.08 + 0.84 * (1 - Math.exp(-elapsed / PACE_SECONDS[kind]));
  const stage =
    elapsed < 1.5
      ? t("parseStageReading")
      : elapsed < 6
        ? t(kind === "image" ? "parseStageReceipt" : "parseStageThinking")
        : t("parseStageAlmost");

  return (
    <div>
      <div
        className="h-0.5 w-full overflow-hidden rounded-full bg-border/60"
        role="progressbar"
        aria-label={stage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <div
          className="parse-bar h-full rounded-full bg-primary"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-muted">
        <span className="flex items-center gap-2">
          <span
            className="wake-dot h-1.5 w-1.5 rounded-full bg-primary"
            aria-hidden="true"
          />
          {stage}…
        </span>
        {elapsed >= 2 && (
          <span className="normal-case tabular-nums">
            {Math.floor(elapsed)}s
          </span>
        )}
      </div>
    </div>
  );
}
