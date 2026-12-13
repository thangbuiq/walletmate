import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { MaskedAmount } from "@/components/shared/MaskedAmount";
import { I18nProvider } from "@/lib/i18n";
import {
  formatMaskedCurrency,
  MASKED_PERCENT,
  resolveRevealed,
} from "@/lib/privacy";

describe("resolveRevealed", () => {
  test("follows the saved default when the user has not revealed", () => {
    expect(resolveRevealed(true, null)).toBe(false);
    expect(resolveRevealed(false, null)).toBe(true);
  });

  test("a screen reveal wins while the default is unchanged", () => {
    expect(
      resolveRevealed(true, { revealed: true, forHideDefault: true }),
    ).toBe(true);
    expect(
      resolveRevealed(false, { revealed: false, forHideDefault: false }),
    ).toBe(false);
  });

  test("changing the setting discards an older reveal", () => {
    // Revealed while hiding by default, then the user turns hiding off and on.
    expect(
      resolveRevealed(false, { revealed: true, forHideDefault: true }),
    ).toBe(true);
    expect(
      resolveRevealed(true, { revealed: false, forHideDefault: false }),
    ).toBe(false);
  });
});

describe("masks", () => {
  test("have a fixed length and no digits", () => {
    for (const mask of [
      formatMaskedCurrency("VND"),
      formatMaskedCurrency("USD"),
      MASKED_PERCENT,
    ]) {
      expect(mask).not.toMatch(/\d/);
    }
    expect(formatMaskedCurrency("VND")).toBe("••••• ₫");
  });
});

describe("MaskedAmount", () => {
  const render = (sensitive: boolean) =>
    renderToString(
      <I18nProvider>
        <MaskedAmount
          value="15.000.000 ₫"
          mask={formatMaskedCurrency("VND")}
          sensitive={sensitive}
        />
      </I18nProvider>,
    );

  test("never prints digits while masked", () => {
    const html = render(true);
    // Check text content only (the icon's SVG path data contains numbers).
    const text = html.replace(/<[^>]*>/g, "");
    expect(text).not.toMatch(/\d/);
    expect(html).not.toContain("15.000.000");
    expect(html).toContain("•••••");
    expect(html).toContain('aria-label="Thu nhập đang ẩn"');
  });

  test("shows values that are not sensitive", () => {
    expect(render(false)).toContain("15.000.000 ₫");
  });
});
