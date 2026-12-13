/**
 * The script of the self-playing demo, as a function of time. Each round plays
 * one example: a sentence typed into smart input, or a snapped receipt.
 */

export const TICK_MS = 80;

// In ticks. The pauses are long enough to read the caption.
const LEAD = 6;
const PRESS = 7;
const SHUTTER = 12;
const PARSE = 15;
const SHOW = 30;

export type DemoKind = "text" | "photo";

export type DemoStage = "typing" | "sending" | "snapping" | "parsing" | "done";

export type DemoFrame = {
  stage: DemoStage;
  /** How much of the sentence is in the input. */
  typed: number;
};

/** Ticks one round takes; `length` is the sentence's, unused for a photo. */
export function roundLength(kind: DemoKind, length: number) {
  const input = kind === "text" ? LEAD + length + PRESS : SHUTTER;
  return input + PARSE + SHOW;
}

export function demoFrame(
  tick: number,
  kind: DemoKind,
  length: number,
): DemoFrame {
  let t = tick;
  const before = (ticks: number) => {
    if (t < ticks) return true;
    t -= ticks;
    return false;
  };

  if (kind === "text") {
    if (before(LEAD)) return { stage: "typing", typed: 0 };
    if (before(length)) return { stage: "typing", typed: t + 1 };
    if (before(PRESS)) return { stage: "sending", typed: length };
    if (before(PARSE)) return { stage: "parsing", typed: length };
  } else {
    if (before(SHUTTER)) return { stage: "snapping", typed: 0 };
    if (before(PARSE)) return { stage: "parsing", typed: 0 };
  }
  return { stage: "done", typed: 0 };
}
