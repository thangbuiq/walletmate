"use client";

import { useCallback } from "react";
import { createStoredChoice } from "@/lib/stored-choice";

/**
 * Tiny mechanical-keyboard style feedback, synthesized with Web Audio so there
 * are no audio files to download or cache. A short noise burst is the "click",
 * a quickly falling sine is the "thock", and a soft pair of notes is the
 * reward. Everything is gated by one saved setting (on by default).
 */

export const SOUND_STORAGE_KEY = "walletmate-sound";

export type SoundName =
  | "tap" // a plain press: submit, toggle
  | "done" // the AI has read the input
  | "add" // a transaction was added
  | "remove" // reject / delete
  | "error";

const useSoundChoice = createStoredChoice<"on" | "off">(
  SOUND_STORAGE_KEY,
  ["on", "off"],
  "on",
);

/** The saved "Sound effects" setting for the settings screen. */
export function useSoundEnabled(): [boolean, (enabled: boolean) => void] {
  const [value, setValue] = useSoundChoice();
  const setEnabled = useCallback(
    (enabled: boolean) => setValue(enabled ? "on" : "off"),
    [setValue],
  );
  return [value === "on", setEnabled];
}

/** Read outside React, so any handler can play a sound. On unless turned off. */
export function isSoundEnabled(): boolean {
  try {
    return localStorage.getItem(SOUND_STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

type AudioCtor = typeof AudioContext;

let context: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function getContext(): AudioContext | null {
  if (context) return context;
  const Ctor: AudioCtor | undefined =
    typeof window === "undefined"
      ? undefined
      : (window.AudioContext ??
        (window as unknown as { webkitAudioContext?: AudioCtor })
          .webkitAudioContext);
  if (!Ctor) return null;
  try {
    context = new Ctor();
  } catch {
    return null;
  }
  return context;
}

function noiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noise) return noise;
  const length = Math.floor(ctx.sampleRate * 0.08);
  noise = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return noise;
}

/** The sharp top of a key press: filtered noise with a very fast decay. */
function click(
  ctx: AudioContext,
  out: AudioNode,
  at: number,
  freq: number,
  gain: number,
  decay: number,
) {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = 1.4;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + 0.001);
  env.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  source.connect(filter).connect(env).connect(out);
  source.start(at);
  source.stop(at + decay + 0.02);
}

/** The body of the press: a low sine that drops in pitch. */
function thock(
  ctx: AudioContext,
  out: AudioNode,
  at: number,
  freq: number,
  gain: number,
  decay: number,
) {
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.5, at + decay);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + 0.004);
  env.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  osc.connect(env).connect(out);
  osc.start(at);
  osc.stop(at + decay + 0.02);
}

/** A soft bell-like note for the reward. */
function chime(
  ctx: AudioContext,
  out: AudioNode,
  at: number,
  freq: number,
  gain: number,
  decay: number,
) {
  for (const [ratio, level] of [
    [1, 1],
    [2.01, 0.25],
  ] as const) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq * ratio;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(gain * level, at + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    osc.connect(env).connect(out);
    osc.start(at);
    osc.stop(at + decay + 0.02);
  }
}

function buzz(
  ctx: AudioContext,
  out: AudioNode,
  at: number,
  freq: number,
  gain: number,
) {
  const osc = ctx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.value = freq;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 500;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + 0.005);
  env.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
  osc.connect(filter).connect(env).connect(out);
  osc.start(at);
  osc.stop(at + 0.11);
}

const PATTERNS: Record<
  SoundName,
  (ctx: AudioContext, out: AudioNode, t: number) => void
> = {
  tap(ctx, out, t) {
    click(ctx, out, t, 3400, 0.5, 0.025);
    thock(ctx, out, t, 190, 0.5, 0.06);
  },
  done(ctx, out, t) {
    // A quick two-step ratchet, then one bright note.
    click(ctx, out, t, 3000, 0.35, 0.02);
    click(ctx, out, t + 0.05, 3800, 0.35, 0.02);
    thock(ctx, out, t + 0.05, 220, 0.3, 0.05);
    chime(ctx, out, t + 0.1, 988, 0.14, 0.22);
  },
  add(ctx, out, t) {
    // Press, release, then a rising pair of notes.
    click(ctx, out, t, 2600, 0.7, 0.03);
    thock(ctx, out, t, 150, 0.8, 0.1);
    click(ctx, out, t + 0.075, 4200, 0.25, 0.015);
    chime(ctx, out, t + 0.09, 784, 0.16, 0.28);
    chime(ctx, out, t + 0.15, 1175, 0.16, 0.4);
  },
  remove(ctx, out, t) {
    click(ctx, out, t, 1800, 0.4, 0.03);
    thock(ctx, out, t, 130, 0.55, 0.09);
  },
  error(ctx, out, t) {
    buzz(ctx, out, t, 110, 0.18);
    buzz(ctx, out, t + 0.11, 98, 0.18);
  },
};

const VIBRATION: Record<SoundName, number | number[]> = {
  tap: 6,
  done: [8, 30, 8],
  add: [10, 40, 16],
  remove: 12,
  error: [30, 40, 30],
};

/**
 * Play one effect, and a tiny haptic tick where the device has one. Does
 * nothing when sound is off. Browsers only start audio after a user gesture,
 * so the first call comes from a press; later calls (like the AI finishing)
 * reuse the unlocked context.
 */
export function playSound(name: SoundName): void {
  if (!isSoundEnabled()) return;
  try {
    navigator.vibrate?.(VIBRATION[name]);
  } catch {
    // Not every browser allows vibration.
  }
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === "suspended") void ctx.resume();
  const master = ctx.createGain();
  master.gain.value = 0.7;
  master.connect(ctx.destination);
  PATTERNS[name](ctx, master, ctx.currentTime + 0.005);
}
