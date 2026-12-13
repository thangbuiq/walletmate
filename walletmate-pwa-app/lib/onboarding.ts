import type { UserSettings } from "@/lib/user-settings";

/** Set once this device has been through onboarding with the demo account. */
export const DEMO_ONBOARDED_KEY = "walletmate-demo-onboarded";

/**
 * Real accounts remember onboarding in the database. The demo account is shared
 * by every visitor, so each device remembers it for itself.
 */
export function needsOnboarding(
  settings: UserSettings | undefined,
  demoOnboarded: boolean,
) {
  if (!settings || settings.currencyConfirmed) return false;
  return !(settings.isDemo && demoOnboarded);
}
