import { describe, expect, test } from "bun:test";
import { PALETTE_BOOT_SCRIPT, PALETTE_CSS, PALETTES } from "@/lib/palette";

describe("palettes", () => {
  test("ids are unique and every color is a valid hex", () => {
    const ids = PALETTES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of PALETTES) {
      for (const v of [p.dark, p.light]) {
        const colors = Object.entries(v)
          .filter(([key]) => key !== "name")
          .flatMap(([, value]) => value);
        for (const c of colors) expect(c).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  test("every theme but Classic emits a dark and a light rule", () => {
    for (const p of PALETTES) {
      const dark = PALETTE_CSS.includes(`.dark[data-palette="${p.id}"]{`);
      const light = PALETTE_CSS.includes(`.light[data-palette="${p.id}"]{`);
      expect(dark).toBe(p.id !== "classic");
      expect(light).toBe(p.id !== "classic");
    }
    expect(PALETTE_CSS).toContain("--chart-8:");
    expect(PALETTE_CSS).toContain("--primary-foreground:");
  });

  test("boot script only accepts known ids", () => {
    expect(PALETTE_BOOT_SCRIPT).toContain('"catppuccin"');
    expect(PALETTE_BOOT_SCRIPT).toContain("indexOf(p)>=0");
  });

  test("boot script moves Rosé Pine users to Nothing", () => {
    const saved = new Map([["walletmate-palette", "rosepine"]]);
    const dataset: Record<string, string> = {};
    new Function("localStorage", "document", PALETTE_BOOT_SCRIPT)(
      {
        getItem: (k: string) => saved.get(k) ?? null,
        setItem: (k: string, v: string) => saved.set(k, v),
      },
      { documentElement: { dataset } },
    );
    expect(saved.get("walletmate-palette")).toBe("nothing");
    expect(dataset.palette).toBe("nothing");
  });
});
