"use client";

import { useState } from "react";
import { PencilLine, WifiOff } from "lucide-react";
import { AiEntryIcon } from "@/components/shared/AiEntryIcon";
import { ManualEntry } from "@/components/forms/ManualEntry";
import { SmartInput } from "@/components/shared/SmartInput";
import { useOnline } from "@/hooks/use-online";
import { useI18n } from "@/lib/i18n";
import { createStoredChoice } from "@/lib/stored-choice";

export type EntryMode = "smart" | "manual";

const useEntryMode = createStoredChoice<EntryMode>(
  "walletmate-entry-mode",
  ["smart", "manual"],
  "smart",
);

/**
 * The one place to add a transaction: AI smart input first, with a switch
 * right below it to a plain manual form. The last choice is remembered.
 */
export function EntryPanel({ footer }: { footer?: React.ReactNode }) {
  const { t } = useI18n();
  const online = useOnline();
  const [mode, setMode] = useEntryMode();
  // Only move focus after a deliberate switch, never on page load.
  const [switched, setSwitched] = useState(false);

  const choose = (next: EntryMode) => {
    setSwitched(true);
    setMode(next);
  };

  // AI parsing needs the network; manual entry is queued offline.
  const showSmart = mode === "smart" && online;

  return (
    <div className="space-y-3">
      {showSmart ? (
        <SmartInput onUseManual={() => choose("manual")} />
      ) : (
        <>
          {mode === "smart" && !online && (
            <p
              role="status"
              className="flex items-center gap-2 rounded-[3px] border border-primary/25 bg-primary/5 px-3 py-2 font-sans text-sm text-foreground"
            >
              <WifiOff className="h-4 w-4 shrink-0 text-primary" />
              {t("smartOfflineHint")}
            </p>
          )}
          <ManualEntry autoFocus={switched} />
        </>
      )}

      {/* A segmented control, not a button: the selected side is outlined
          rather than filled, so it never looks like the submit action. */}
      <div
        role="radiogroup"
        aria-label={t("entryModeLabel")}
        data-segmented
        className="grid w-full grid-cols-2 gap-1 rounded-[6px] border border-border bg-background p-1"
      >
        {(
          [
            { value: "smart", label: t("smartMode"), Icon: AiEntryIcon },
            { value: "manual", label: t("manualMode"), Icon: PencilLine },
          ] as const
        ).map(({ value, label, Icon }) => {
          const active = mode === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => choose(value)}
              className={`flex min-h-11 cursor-pointer touch-manipulation items-center justify-center gap-1.5 whitespace-nowrap rounded-[4px] border px-2 font-sans text-sm transition-colors ${
                active
                  ? "border-primary/40 bg-card font-medium text-primary shadow-sm"
                  : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>
      {footer}
    </div>
  );
}
