import { describe, expect, test } from "bun:test";
import {
  dayPeriod,
  fillName,
  pickGreeting,
  type DayPeriod,
} from "@/lib/greeting";

describe("greeting", () => {
  test("day periods", () => {
    expect(dayPeriod(4)).toBe("night");
    expect(dayPeriod(5)).toBe("morning");
    expect(dayPeriod(11)).toBe("noon");
    expect(dayPeriod(13)).toBe("afternoon");
    expect(dayPeriod(18)).toBe("evening");
    expect(dayPeriod(22)).toBe("night");
  });

  test("fills or cleanly drops the name", () => {
    expect(fillName("Chào buổi sáng, {name}!", "Thắng")).toBe(
      "Chào buổi sáng, Thắng!",
    );
    expect(fillName("Chào buổi sáng, {name}!", null)).toBe("Chào buổi sáng!");
    expect(fillName("Dậy rồi à {name}, cà phê chưa?", "")).toBe(
      "Dậy rồi à, cà phê chưa?",
    );
    expect(fillName("Hello there, night owl {name}!", undefined)).toBe(
      "Hello there, night owl!",
    );
  });

  test("picks a line for the period", () => {
    const first = pickGreeting("morning", "en", () => 0);
    expect(first.line).toBe("Good morning, {name}!");
    const last = pickGreeting("night", "vi", () => 0.999);
    expect(last.line).toBe("Ngủ ngon nha {name}!");
  });

  test("every line stays short enough for one row", () => {
    const hours: DayPeriod[] = [
      "morning",
      "noon",
      "afternoon",
      "evening",
      "night",
    ];
    for (const language of ["vi", "en"] as const) {
      for (const period of hours) {
        for (let i = 0; i < 10; i++) {
          const { line } = pickGreeting(period, language, () => i / 10);
          expect(fillName(line, "Hermes").length).toBeLessThanOrEqual(24);
        }
      }
    }
  });
});
