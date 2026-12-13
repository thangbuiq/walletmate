"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { resolveRevealed, type RevealOverride } from "@/lib/privacy";
import { createStoredChoice } from "@/lib/stored-choice";

const useHideIncomeChoice = createStoredChoice<"on" | "off">(
  "walletmate-hide-income",
  ["on", "off"],
  // Off by default: income is shown until the user turns hiding on.
  "off",
);

/** The saved "Hide income by default" setting (kept in localStorage). */
export function useHideIncomeDefault(): [boolean, (hide: boolean) => void] {
  const [value, setValue] = useHideIncomeChoice();
  const setHide = useCallback(
    (hide: boolean) => setValue(hide ? "on" : "off"),
    [setValue],
  );
  return [value === "on", setHide];
}

type IncomeVisibility = {
  /** True when income amounts on this screen are shown. */
  revealed: boolean;
  toggleRevealed: () => void;
};

const IncomeVisibilityContext = createContext<IncomeVisibility>({
  revealed: false,
  toggleRevealed: () => {},
});

function IncomeVisibilityProvider({ children }: { children: React.ReactNode }) {
  const [hideByDefault] = useHideIncomeDefault();
  const [override, setOverride] = useState<RevealOverride | null>(null);
  const revealed = resolveRevealed(hideByDefault, override);

  // Leaving the app (switching apps, locking the phone) hides income again.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") setOverride(null);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const toggleRevealed = useCallback(
    () => setOverride({ revealed: !revealed, forHideDefault: hideByDefault }),
    [revealed, hideByDefault],
  );

  const value = useMemo(
    () => ({ revealed, toggleRevealed }),
    [revealed, toggleRevealed],
  );

  return (
    <IncomeVisibilityContext.Provider value={value}>
      {children}
    </IncomeVisibilityContext.Provider>
  );
}

/**
 * Keyed by route: a reveal lasts only for the current screen, and moving to
 * another screen starts from the saved default again.
 */
export function IncomeVisibilityBoundary({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  return (
    <IncomeVisibilityProvider key={pathname}>
      {children}
    </IncomeVisibilityProvider>
  );
}

export function useIncomeVisibility() {
  return useContext(IncomeVisibilityContext);
}
