"use client";

import { useEffect } from "react";
import { isStandalone } from "@/lib/pwa";

/**
 * Blocks pinch zoom in the installed app. CSS `touch-action` in globals.css
 * covers most browsers; iOS Safari also needs its gesture events cancelled.
 */
export function PwaZoomLock() {
  useEffect(() => {
    if (!isStandalone()) return;
    const block = (event: Event) => event.preventDefault();
    document.addEventListener("gesturestart", block, { passive: false });
    return () => document.removeEventListener("gesturestart", block);
  }, []);
  return null;
}
