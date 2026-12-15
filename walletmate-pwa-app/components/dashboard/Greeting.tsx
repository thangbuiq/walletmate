"use client";

import { useSyncExternalStore } from "react";
import { useI18n } from "@/lib/i18n";
import {
  dayPeriod,
  fillName,
  lineLength,
  pickGreeting,
  shortName,
} from "@/lib/greeting";
import type { Language } from "@/lib/i18n/translations";

// One pick per page load (and language), so it stays put while you use the
// page but changes the next time you open the app.
const picks = new Map<string, ReturnType<typeof pickGreeting>>();

function currentPick(language: Language) {
  const period = dayPeriod(new Date().getHours());
  const key = `${language}-${period}`;
  let pick = picks.get(key);
  if (!pick) {
    pick = pickGreeting(period, language);
    picks.set(key, pick);
  }
  return pick;
}

const noopSubscribe = () => () => {};

/** Time-of-day greeting, picked at random on the device. */
export function Greeting({ name }: { name?: string | null }) {
  const { language } = useI18n();
  // The server cannot know the user's local time: render on the client only.
  const pick = useSyncExternalStore(
    noopSubscribe,
    () => currentPick(language),
    () => null,
  );

  const line = pick ? fillName(pick.line, shortName(name, language)) : "";

  return (
    // The wrapper is the size reference: the title shrinks to stay on one line.
    <div className="page-title-fit">
      {/* Not an <h1>: the global h1 size (2.5rem+) would override this size. */}
      <p
        role="heading"
        aria-level={1}
        className="page-title min-h-[1.1em]"
        style={
          { "--chars": Math.max(lineLength(line), 1) } as React.CSSProperties
        }
      >
        {pick && (
          <span className="motion-safe:animate-[fade-in_300ms_ease-out]">
            {line}
          </span>
        )}
      </p>
    </div>
  );
}
