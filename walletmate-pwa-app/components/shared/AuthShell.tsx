import { cn } from "@/lib/utils";

/** Buttons shared by sign-in and onboarding, and the onboarding page frame. */
export const AUTH_PRIMARY_BUTTON =
  "flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-primary px-4 font-mono text-sm uppercase tracking-[0.08em] text-primary-foreground transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50";

export const AUTH_SECONDARY_BUTTON =
  "flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-border px-4 font-mono text-sm uppercase tracking-[0.08em] text-foreground transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50";

export function AuthShell({
  titleId,
  title,
  description,
  plain = false,
  stepKey,
  footer,
  children,
}: {
  titleId?: string;
  title: string;
  description?: string;
  /** No card around the content, for content that draws its own. */
  plain?: boolean;
  /** For multi-step screens: a new value replays the entrance. */
  stepKey?: string;
  /** Stays in place while the steps above it change. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full w-full items-center justify-center px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))]">
      <div className="w-full max-w-md space-y-5">
        <header key={`title-${stepKey}`} className="step-in text-center">
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-primary">
            walletmate
          </p>
          {/* Not an <h1>: the global dot-matrix heading font breaks up
              Vietnamese diacritics and is hard to read here. */}
          <p
            id={titleId}
            role="heading"
            aria-level={1}
            className="mt-3 font-sans text-[1.75rem] font-semibold leading-tight text-foreground"
          >
            {title}
          </p>
          {description && (
            <p className="mt-2 font-sans text-sm leading-6 text-muted">
              {description}
            </p>
          )}
        </header>
        <div
          key={`body-${stepKey}`}
          className={cn(
            "step-in step-in-late",
            // One height for every step, so the footer does not jump.
            stepKey && "flex min-h-[22rem] flex-col justify-center",
          )}
        >
          <div
            className={cn(
              !plain && "rounded-[8px] border border-border bg-card p-5",
            )}
          >
            {children}
          </div>
        </div>
        {footer}
      </div>
    </div>
  );
}
