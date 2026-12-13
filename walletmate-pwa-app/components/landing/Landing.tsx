"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import Scene3D from "@/components/scene-3d";
import { AnimatedContainer } from "@/components/ui/animated-container";
import { LoginForm } from "@/components/landing/LoginForm";
import { Previews } from "@/components/landing/Previews";
import { AutoDemo } from "@/components/shared/AutoDemo";

const FEATURES = ["AI input", "Receipt scan", "Spending insights"];

export function Landing({
  githubOAuthEnabled,
}: {
  githubOAuthEnabled: boolean;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  // The theme is only known in the browser: render the server's guess first.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const dark = !mounted || resolvedTheme === "dark";

  // /login and sign-out arrive as /#login. The browser jumps before the page
  // has its full height, so scroll there again once it has.
  useEffect(() => {
    if (window.location.hash !== "#login") return;
    const timer = setTimeout(
      () => document.getElementById("login")?.scrollIntoView(),
      300,
    );
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <Scene3D />

      {/* Theme toggle; the name is the headline below */}
      <header className="fixed right-0 top-0 z-20 px-6 py-4">
        <button
          onClick={() => setTheme(dark ? "light" : "dark")}
          className="flex h-8 w-8 items-center justify-center rounded-[3px] text-text-dim/60 transition-colors hover:text-foreground cursor-pointer"
          aria-label="Toggle theme"
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      <main className="relative z-10">
        {/* First screen: the app working, with no scrolling needed */}
        <section className="relative flex min-h-svh w-full flex-col items-center justify-center gap-5 px-5 pb-16 pt-12 lg:flex-row lg:gap-20 lg:pb-32">
          {/* Name, promise, features: the whole pitch in a glance */}
          <div className="step-in flex flex-col items-center gap-2 text-center lg:items-start lg:gap-4 lg:text-left">
            <h1 className="font-serif text-[1.75rem] leading-none text-foreground lg:text-[3rem]">
              walletmate
            </h1>
            <p className="font-sans text-lg font-semibold text-foreground lg:text-2xl">
              <span className="text-primary">Type</span> it.{" "}
              <span className="text-primary">Snap</span> it. Sorted.
            </p>
            <p className="hidden max-w-[320px] font-sans text-base text-text-dim lg:block">
              The AI expense tracker that does the bookkeeping for you.
            </p>
            <ul className="flex flex-wrap justify-center gap-1.5 lg:justify-start">
              {FEATURES.map((label) => (
                <li
                  key={label}
                  className="rounded-full border border-border px-2.5 py-1 font-sans text-xs text-foreground lg:text-sm"
                >
                  {label}
                </li>
              ))}
            </ul>
          </div>
          <div className="step-in step-in-late w-full max-w-md">
            <AutoDemo currency="VND" language="en" />
          </div>

          {/* The scroll note, pinned to the bottom of the first screen */}
          <a
            href="#login"
            className="scroll-indicator absolute bottom-2 left-1/2 flex -translate-x-1/2 select-none flex-col items-center gap-1.5 lg:bottom-8"
          >
            <span className="font-mono text-[0.6rem] uppercase tracking-[0.25em] text-text-dim/60">
              Scroll
            </span>
            <span className="scroll-dot h-1.5 w-1.5 rounded-full bg-text-dim/60" />
            <span className="h-5 w-px bg-gradient-to-b from-text-dim/40 to-transparent lg:h-10" />
          </a>
        </section>

        {/* Below: what you learn, then sign-in. /login leads to sign-in */}
        <section className="w-full px-5 pt-10">
          <div className="mx-auto w-full max-w-sm">
            <Previews />
          </div>
        </section>

        <section
          id="login"
          className="w-full px-5 pb-[calc(3rem+env(safe-area-inset-bottom))] pt-8"
        >
          <AnimatedContainer
            animation="slide-up"
            duration={0.6}
            className="mx-auto w-full max-w-sm"
          >
            {/* Same small title as the previews above */}
            <p
              role="heading"
              aria-level={2}
              className="mb-2 font-mono text-[0.7rem] uppercase tracking-[0.15em] text-primary"
            >
              Sign in
            </p>
            <LoginForm githubOAuthEnabled={githubOAuthEnabled} />
          </AnimatedContainer>
        </section>
      </main>
    </>
  );
}
