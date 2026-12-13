"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Camera, Check, ImageIcon, Loader2 } from "lucide-react";
import { ReceiptArt } from "@/components/shared/ReceiptArt";
import { categoryLabel } from "@/lib/categories";
import {
  DEMO_EXAMPLES,
  demoAmount,
  nextExample,
  typedAmount,
} from "@/lib/demo-examples";
import {
  demoFrame,
  roundLength,
  TICK_MS,
  type DemoStage,
} from "@/lib/demo-timeline";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { translations, type Language } from "@/lib/i18n/translations";
import { cn, formatCurrency } from "@/lib/utils";
import type { CurrencyCode } from "@/types";

const CAPTIONS: Record<DemoStage, TranslationKey> = {
  typing: "demoTyping",
  sending: "demoSending",
  snapping: "demoSnapping",
  parsing: "demoParsing",
  done: "demoDone",
};

/** Rounds remembered: they feed the chart and are not repeated right away. */
const MEMORY = 3;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * The app using itself: it types a sentence or snaps a receipt, in random
 * turns, and the results feed a small chart. Sample data only: no AI call,
 * nothing saved.
 */
export function AutoDemo({
  currency,
  language,
}: {
  currency: CurrencyCode;
  /** For pages written in one language, whatever the app is set to. */
  language?: Language;
}) {
  const i18n = useI18n();
  const t = language
    ? (key: TranslationKey) => translations[language][key]
    : i18n.t;
  const still = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
  const [play, setPlay] = useState({
    current: 0,
    tick: 0,
    recent: [] as number[],
  });

  const example = DEMO_EXAMPLES[play.current];
  const sentence =
    example.kind === "text"
      ? t(example.text).replace(
          "{amount}",
          typedAmount(example.amount[currency], currency),
        )
      : "";
  const length = roundLength(example.kind, sentence.length);

  useEffect(() => {
    if (still) return;
    const timer = setInterval(
      () =>
        setPlay(({ current, tick, recent }) => {
          if (tick + 1 < length) return { current, tick: tick + 1, recent };
          return {
            current: nextExample(current, recent),
            tick: 0,
            recent: [current, ...recent].slice(0, MEMORY),
          };
        }),
      TICK_MS,
    );
    return () => clearInterval(timer);
  }, [still, length]);

  // Without motion, show the finished picture.
  const frame = demoFrame(
    still ? length - 1 : play.tick,
    example.kind,
    sentence.length,
  );
  const { stage } = frame;
  const done = stage === "done";
  const photo = example.kind === "photo" && !done;
  /** Nothing to send, like the real input at rest. */
  const empty = !photo && frame.typed === 0;

  // Spending by category over the latest rounds, biggest first.
  const totals = new Map<string, number>();
  for (const index of done ? [play.current, ...play.recent] : play.recent) {
    const item = DEMO_EXAMPLES[index];
    totals.set(
      item.category,
      (totals.get(item.category) ?? 0) + demoAmount(item, currency),
    );
  }
  const spent = [...totals.values()].reduce((sum, value) => sum + value, 0);
  const bars = [...totals].sort((a, b) => b[1] - a[1]).slice(0, 3);

  return (
    <div>
      <p className="sr-only">{t("demoSummary")}</p>
      <div aria-hidden="true" className="space-y-3">
        <p className="text-center font-sans text-[1rem] font-medium text-primary">
          {t(CAPTIONS[stage])}
        </p>

        {/* A look-alike of smart input */}
        <div
          data-segmented
          className="flex items-center gap-2 overflow-hidden rounded-[4px] border border-border bg-card p-2"
        >
          <span
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-primary/40 bg-primary/10 text-primary transition-colors duration-300",
              stage === "snapping" && "bg-primary text-primary-foreground",
            )}
          >
            <Camera className="h-5 w-5" />
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-2 font-sans text-foreground">
            {photo ? (
              <>
                <ImageIcon className="h-4 w-4 shrink-0 text-primary" />
                <span className="truncate">{t("demoReceipt")}</span>
              </>
            ) : done ? (
              <span className="truncate px-1 text-muted">
                {t("smartInputPlaceholder")}
              </span>
            ) : (
              <span className="truncate px-1">
                {sentence.slice(0, frame.typed)}
                {stage === "typing" && (
                  <span className="ml-0.5 animate-pulse text-primary">|</span>
                )}
              </span>
            )}
          </span>
          <span
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition duration-300",
              empty && "opacity-50",
              stage === "sending" && "brightness-125",
            )}
          >
            {stage === "parsing" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
          </span>
        </div>

        {/* Fixed height, so nothing below jumps between rounds */}
        <div className="flex h-36 items-center gap-4 px-1">
          {example.kind === "photo" && (
            <ReceiptArt
              key={play.current}
              currency={currency}
              title={t(example.store)}
              items={example.items.map((item) => ({
                name: t(item.name),
                price: item.price[currency],
              }))}
              total={t("demoTotal")}
              scanning={stage === "parsing"}
            />
          )}
          <div className="min-w-0 flex-1">
            {stage === "parsing" && <div className="skeleton h-16 w-full" />}
            {done && (
              <div className="flex h-16 flex-col justify-center rounded-[4px] border border-border bg-card px-3 animate-in">
                <span className="truncate font-sans text-sm font-medium leading-6 text-foreground">
                  {categoryLabel(example.category, t)}
                </span>
                <span className="display-number whitespace-nowrap font-mono text-lg leading-6 text-destructive">
                  -{formatCurrency(demoAmount(example, currency), currency)}
                </span>
              </div>
            )}
          </div>
        </div>

        <ul className="h-[6.5rem] space-y-2 rounded-[4px] border border-border bg-card p-3">
          {[0, 1, 2].map((slot) => {
            const [category, value] = bars[slot] ?? [];
            const share = value ? Math.round((value / spent) * 100) : 0;
            return (
              <li key={slot} className="flex h-5 items-center gap-3">
                <span className="min-w-0 flex-1 truncate font-sans text-sm text-foreground">
                  {category ? categoryLabel(category, t) : ""}
                </span>
                <span className="h-2 w-2/5 shrink-0 overflow-hidden rounded-full bg-border">
                  <span
                    className="block h-full rounded-full bg-primary transition-[width] duration-700"
                    style={{ width: `${share}%` }}
                  />
                </span>
                <span className="w-10 text-right font-mono text-xs text-muted">
                  {share}%
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
