import { describe, expect, test } from "bun:test";
import { isIos } from "@/lib/pwa";

describe("isIos", () => {
  test("detects iPhone and iPadOS posing as a Mac", () => {
    expect(isIos("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)", 5)).toBe(true);
    expect(isIos("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5)).toBe(
      true,
    );
  });

  test("leaves desktop Mac and Android alone", () => {
    expect(isIos("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0)).toBe(
      false,
    );
    expect(isIos("Mozilla/5.0 (Linux; Android 15)", 5)).toBe(false);
  });
});
