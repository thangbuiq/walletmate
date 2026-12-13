import { describe, expect, test } from "bun:test";
import { formatCurrency, toDotCurrency } from "@/lib/utils";

describe("toDotCurrency", () => {
  test("swaps the dong sign for a letter the dot font has", () => {
    const dot = toDotCurrency(formatCurrency(15000, "VND"));
    expect(dot).toContain("đ");
    expect(dot).not.toContain("₫");
  });

  test("leaves dollars alone", () => {
    expect(toDotCurrency("$12.50")).toBe("$12.50");
  });
});
