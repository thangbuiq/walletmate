"use client";

/** Chromium's install event; not part of the DOM typings. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** "native": one tap install. "ios" / "manual": the user uses the browser menu. */
export type InstallState = "installed" | "native" | "ios" | "manual";

export function isIos(userAgent: string, maxTouchPoints: number) {
  // iPadOS reports itself as a Mac, but it is the only one with a touch screen.
  return (
    /iphone|ipad|ipod/i.test(userAgent) ||
    (/macintosh/i.test(userAgent) && maxTouchPoints > 1)
  );
}

export function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let justInstalled = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

// Listen at import time: the event fires once, often before the banner mounts.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    justInstalled = true;
    notify();
  });
}

export function subscribeInstall(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getInstallState(): InstallState {
  if (justInstalled || isStandalone()) return "installed";
  if (deferredPrompt) return "native";
  return isIos(navigator.userAgent, navigator.maxTouchPoints)
    ? "ios"
    : "manual";
}

export async function promptInstall() {
  const event = deferredPrompt;
  if (!event) return;
  // A prompt event can only be used once.
  deferredPrompt = null;
  await event.prompt();
  await event.userChoice;
  notify();
}
