import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { isSoundEnabled, playSound, SOUND_STORAGE_KEY } from "@/lib/sound";

const g = globalThis as unknown as Record<string, unknown>;

function makeStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
  };
}

describe("sound setting", () => {
  beforeEach(() => {
    g.localStorage = makeStorage();
  });
  afterEach(() => {
    delete g.localStorage;
  });

  test("is on by default", () => {
    expect(isSoundEnabled()).toBe(true);
  });

  test("is off only when saved as off", () => {
    g.localStorage = makeStorage({ [SOUND_STORAGE_KEY]: "off" });
    expect(isSoundEnabled()).toBe(false);
    g.localStorage = makeStorage({ [SOUND_STORAGE_KEY]: "on" });
    expect(isSoundEnabled()).toBe(true);
  });

  test("stays on when storage is unavailable", () => {
    delete g.localStorage;
    expect(isSoundEnabled()).toBe(true);
  });
});

describe("playSound", () => {
  afterEach(() => {
    delete g.localStorage;
    delete g.window;
    delete g.navigator;
  });

  test("does nothing, not even a vibration, when sound is off", () => {
    let vibrated = 0;
    g.localStorage = makeStorage({ [SOUND_STORAGE_KEY]: "off" });
    g.window = {
      AudioContext: class {
        constructor() {
          throw new Error("audio must not start while sound is off");
        }
      },
    };
    g.navigator = { vibrate: () => (vibrated += 1) };
    expect(() => playSound("add")).not.toThrow();
    expect(vibrated).toBe(0);
  });

  test("never throws without Web Audio", () => {
    g.localStorage = makeStorage();
    g.window = {};
    expect(() => playSound("tap")).not.toThrow();
  });
});
