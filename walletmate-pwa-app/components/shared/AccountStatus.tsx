"use client";

import { Check, Info } from "lucide-react";
import { useSession } from "next-auth/react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function useIsDemoAccount() {
  const { data: session } = useSession();
  return session?.user?.id === "demo-user";
}

/** Says which account is signed in: a GitHub user or the shared demo. */
export function AccountStatus({ className }: { className?: string }) {
  const { t } = useI18n();
  const { data: session } = useSession();
  const username = session?.user?.githubUsername;

  const demo = useIsDemoAccount();

  if (!username && !demo) return null;

  return (
    <p
      className={cn(
        "flex items-center gap-3 font-sans text-[1rem] text-foreground",
        className,
      )}
    >
      {username ? (
        <>
          <Check className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
          <span className="min-w-0 break-words">
            {t("signedInWithGithub")} <strong>@{username}</strong>
          </span>
        </>
      ) : (
        <>
          <Info className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <span className="min-w-0">{t("demoAccountNotice")}</span>
        </>
      )}
    </p>
  );
}
