import { describe, expect, it } from "vitest";
import {
  FALLBACK_RATES_USD,
  convertCurrencyAmount,
  formatCurrencyAmount,
  getCurrencyDisplayName,
  getCurrencySymbol,
  getFallbackCurrencyData,
  iso2ToFlag,
  mergeCountriesWithRates,
} from "../currency";

describe("Currency and global country utilities (lib/currency)", () => {
  it("converts valid ISO-2 country codes into flag emojis and falls back cleanly", () => {
    expect(iso2ToFlag("IN")).toBe("🇮🇳");
    expect(iso2ToFlag("us")).toBe("🇺🇸");
    expect(iso2ToFlag("JP")).toBe("🇯🇵");
    expect(iso2ToFlag("INVALID")).toBe("🌐");
  });

  it("resolves currency display names and symbols via Intl APIs", () => {
    expect(getCurrencyDisplayName("USD").toLowerCase()).toContain("dollar");
    expect(getCurrencyDisplayName("INR").toLowerCase()).toContain("rupee");
    expect(getCurrencySymbol("USD")).toBe("$");
    expect(getCurrencySymbol("EUR")).toBe("€");
  });

  it("merges raw country lists with available exchange rates and deduplicates cleanly", () => {
    const merged = mergeCountriesWithRates(
      [
        { name: "Japan", currency: "JPY", iso2: "JP" },
        { name: "India", currency: "INR", iso2: "IN" },
        { name: "India Duplicate", currency: "INR", iso2: "IN" },
        { name: "Unknown Currency Land", currency: "ZZZ", iso2: "ZZ" },
        { name: "Bad Code", currency: "US", iso2: "12" },
      ],
      { USD: 1, INR: 84.5, JPY: 151 }
    );

    expect(merged.map((c) => c.countryCode)).toEqual(["IN", "JP"]);
    expect(merged[0]).toMatchObject({
      countryCode: "IN",
      countryName: "India",
      flag: "🇮🇳",
      currencyCode: "INR",
      rateFromUsd: 84.5,
    });
  });

  it("converts amounts accurately across currencies using USD-based rates", () => {
    const rates = { USD: 1, INR: 80, EUR: 0.8 };

    expect(convertCurrencyAmount(100, "USD", "INR", rates)).toBeCloseTo(8000, 4);
    expect(convertCurrencyAmount(8000, "INR", "EUR", rates)).toBeCloseTo(80, 4);
    expect(convertCurrencyAmount(500, "USD", "USD", rates)).toBe(500);
    expect(convertCurrencyAmount(-10, "USD", "INR", rates)).toBe(0);
    expect(convertCurrencyAmount(500, "USD", "MISSING", rates)).toBe(500);
  });

  it("formats currency amounts cleanly and provides non-empty fallback dataset", () => {
    expect(formatCurrencyAmount(12500, "USD")).toContain("12,500");
    expect(formatCurrencyAmount(100000, "INR")).toContain("1,00,000");

    const fallback = getFallbackCurrencyData();
    expect(fallback.source).toBe("fallback");
    expect(fallback.countries.length).toBeGreaterThan(30);
    expect(fallback.rates.USD).toBe(FALLBACK_RATES_USD.USD);
  });
});
