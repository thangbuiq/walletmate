import { describe, expect, test } from "bun:test";
import { DEMO_EXAMPLES, nextExample } from "@/lib/demo-examples";
import { demoFrame, roundLength } from "@/lib/demo-timeline";

const frames = (kind: "text" | "photo") =>
  Array.from({ length: roundLength(kind, 10) }, (_, i) =>
    demoFrame(i, kind, 10),
  );

describe("onboarding demo timeline", () => {
  test("types the sentence one character at a time", () => {
    const typed = frames("text")
      .filter((f) => f.stage === "typing")
      .map((f) => f.typed);
    expect(typed.at(-1)).toBe(10);
    expect(new Set(typed).size).toBe(11);
  });

  test("a photo round never types", () => {
    expect([...new Set(frames("photo").map((f) => f.stage))]).toEqual([
      "snapping",
      "parsing",
      "done",
    ]);
  });
});

describe("demo rotation", () => {
  test("alternates text and photo, avoiding the recent ones", () => {
    let current = 0;
    let recent: number[] = [];
    for (let i = 0; i < 40; i++) {
      const next = nextExample(current, recent);
      expect(DEMO_EXAMPLES[next].kind).not.toBe(DEMO_EXAMPLES[current].kind);
      expect(recent).not.toContain(next);
      recent = [current, ...recent].slice(0, 3);
      current = next;
    }
  });
});
