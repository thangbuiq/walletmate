import { describe, expect, test } from "bun:test";
import { needsOnboarding } from "@/lib/onboarding";

const fresh = { currency: "VND", currencyConfirmed: false } as const;

describe("needsOnboarding", () => {
  test("waits for the account settings", () => {
    expect(needsOnboarding(undefined, false)).toBe(false);
  });

  test("asks a new account, even on a device that tried the demo", () => {
    expect(needsOnboarding(fresh, false)).toBe(true);
    expect(needsOnboarding(fresh, true)).toBe(true);
  });

  test("asks the demo account once per device", () => {
    expect(needsOnboarding({ ...fresh, isDemo: true }, false)).toBe(true);
    expect(needsOnboarding({ ...fresh, isDemo: true }, true)).toBe(false);
  });

  test("never asks again after a choice", () => {
    expect(
      needsOnboarding({ currency: "USD", currencyConfirmed: true }, false),
    ).toBe(false);
  });
});
