"use client";

import { useEffect, useRef, useState } from "react";
import { EyeOff } from "lucide-react";
import { useIncomeVisibility } from "@/components/shared/IncomeVisibility";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const HOLD_MS = 400;
const MOVE_TOLERANCE_PX = 10;

/**
 * Shows an income-related value, or a fixed-length mask while income is
 * hidden. Press and hold a masked value to peek; it hides again on release.
 */
export function MaskedAmount({
  value,
  mask,
  sensitive = true,
  className,
}: {
  /** The formatted real value, e.g. "15.000.000 ₫". */
  value: string;
  /** What to show while hidden, e.g. "••••• ₫". */
  mask: string;
  /** False for values that never need hiding (e.g. expenses). */
  sensitive?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const { revealed } = useIncomeVisibility();
  const [pressing, setPressing] = useState(false);
  const [peeking, setPeeking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    start.current = null;
    setPressing(false);
    setPeeking(false);
  };

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") stop();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  if (!sensitive || revealed) {
    return <span className={className}>{value}</span>;
  }

  return (
    <span
      // Not a button: VoiceOver users reveal with the eye button instead.
      aria-label={t("incomeHidden")}
      data-pressed={pressing || undefined}
      onPointerDown={(event) => {
        start.current = { x: event.clientX, y: event.clientY };
        setPressing(true);
        timer.current = setTimeout(() => setPeeking(true), HOLD_MS);
      }}
      onPointerMove={(event) => {
        const origin = start.current;
        if (!origin || peeking) return;
        const moved = Math.hypot(
          event.clientX - origin.x,
          event.clientY - origin.y,
        );
        // A scroll, not a hold.
        if (moved > MOVE_TOLERANCE_PX) stop();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onContextMenu={(event) => event.preventDefault()}
      className={cn(
        "inline-flex min-w-[7ch] touch-manipulation select-none items-center gap-1 rounded-[3px] tabular-nums [-webkit-touch-callout:none] [-webkit-user-select:none]",
        "transition-colors delay-150 duration-150 motion-reduce:transition-none data-[pressed]:bg-primary/10",
        className,
      )}
    >
      {peeking ? (
        <span aria-live="polite">{value}</span>
      ) : (
        <>
          <span aria-hidden="true" className="opacity-70">
            {mask}
          </span>
          <EyeOff className="h-3 w-3 shrink-0 opacity-50" aria-hidden="true" />
        </>
      )}
    </span>
  );
}
