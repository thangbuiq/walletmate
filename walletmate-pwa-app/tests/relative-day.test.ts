import { describe, expect, test } from "bun:test";
import { relativeDay } from "@/lib/relative-day";

// 2026-12-16 is a Wednesday.
const today = "2026-12-16";

describe("relativeDay", () => {
  test("near days", () => {
    expect(relativeDay("2026-12-16", today, "vi")).toBe("hôm nay");
    expect(relativeDay("2026-12-15", today, "vi")).toBe("hôm qua");
    expect(relativeDay("2026-12-17", today, "en")).toBe("Tomorrow");
  });

  test("this week, Monday to Sunday", () => {
    expect(relativeDay("2026-12-14", today, "vi")).toBe("thứ 2 tuần này");
    expect(relativeDay("2026-12-20", today, "vi")).toBe("chủ nhật tuần này");
    expect(relativeDay("2026-12-19", today, "en")).toBe("This Sat");
  });

  test("last and next week", () => {
    expect(relativeDay("2026-12-08", today, "vi")).toBe("thứ 3 tuần trước");
    expect(relativeDay("2026-12-13", today, "vi")).toBe("chủ nhật tuần trước");
    expect(relativeDay("2026-12-07", today, "en")).toBe("Last Mon");
    expect(relativeDay("2026-12-25", today, "vi")).toBe("thứ 6 tuần sau");
  });

  test("further away shows the date", () => {
    expect(relativeDay("2026-12-06", today, "vi")).toBe("06/12");
    expect(relativeDay("2025-12-30", today, "en")).toBe("30/12/2025");
  });

  test("week boundaries across a new year", () => {
    // 2027-01-01 is a Friday; Monday of that week is 2026-12-28.
    expect(relativeDay("2026-12-28", "2027-01-01", "vi")).toBe(
      "thứ 2 tuần này",
    );
    expect(relativeDay("2026-12-25", "2027-01-01", "vi")).toBe(
      "thứ 6 tuần trước",
    );
  });

  test("malformed input is returned as is", () => {
    expect(relativeDay("soon", today, "vi")).toBe("soon");
  });
});
