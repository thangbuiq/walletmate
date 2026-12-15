"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A short-lived flag for a "that worked" animation. Calling `fire` again while
 * it is running restarts the animation, so quick successive adds each get one.
 */
export function useBurst(duration = 600): [boolean, () => void] {
  const [active, setActive] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const frame = useRef<number | undefined>(undefined);

  const fire = useCallback(() => {
    clearTimeout(timer.current);
    if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    setActive(false);
    frame.current = requestAnimationFrame(() => {
      setActive(true);
      timer.current = setTimeout(() => setActive(false), duration);
    });
  }, [duration]);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    },
    [],
  );

  return [active, fire];
}
