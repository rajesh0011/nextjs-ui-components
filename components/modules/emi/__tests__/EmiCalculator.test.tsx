import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EmiCalculator } from "../EmiCalculator";
import type { CurrencyDataResponse } from "@/lib/currency";

const MOCK_LIVE_CURRENCY_DATA: CurrencyDataResponse = {
  source: "live",
  ratesProvider: "ExchangeRate-API (Open Access)",
  countriesProvider: "CountriesNow API",
  updatedAt: "2026-12-02T00:00:00Z",
  base: "USD",
  rates: {
    USD: 1,
    INR: 85,
    EUR: 0.9,
    JPY: 150,
    GBP: 0.8,
    AED: 3.67,
  },
  countries: [
    {
      countryCode: "DE",
      countryName: "Germany",
      flag: "🇩🇪",
      currencyCode: "EUR",
      currencyName: "Euro",
      currencySymbol: "€",
      rateFromUsd: 0.9,
    },
    {
      countryCode: "IN",
      countryName: "India",
      flag: "🇮🇳",
      currencyCode: "INR",
      currencyName: "Indian Rupee",
      currencySymbol: "₹",
      rateFromUsd: 85,
    },
    {
      countryCode: "JP",
      countryName: "Japan",
      flag: "🇯🇵",
      currencyCode: "JPY",
      currencyName: "Japanese Yen",
      currencySymbol: "¥",
      rateFromUsd: 150,
    },
    {
      countryCode: "GB",
      countryName: "United Kingdom",
      flag: "🇬🇧",
      currencyCode: "GBP",
      currencyName: "British Pound",
      currencySymbol: "£",
      rateFromUsd: 0.8,
    },
    {
      countryCode: "US",
      countryName: "United States",
      flag: "🇺🇸",
      currencyCode: "USD",
      currencyName: "US Dollar",
      currencySymbol: "$",
      rateFromUsd: 1,
    },
  ],
};

describe("EmiCalculator component", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => MOCK_LIVE_CURRENCY_DATA,
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads live global currencies from /api/currency-data and displays EMI metrics & percentiles", async () => {
    render(<EmiCalculator />);

    await waitFor(() => {
      expect(screen.getByTestId("rates-status-badge")).toHaveTextContent(
        /live api • 5 countries/i
      );
    });

    expect(screen.getByTestId("monthly-emi-value")).toHaveTextContent("₹");
    expect(screen.getByTestId("rate-percentile-badge")).toHaveTextContent(
      /%ile/i
    );
    expect(screen.getByTestId("dti-status-badge")).toHaveTextContent(/%/i);
    expect(screen.getByTestId("percentile-milestones")).toHaveTextContent("P50");
  });

  it("searches all countries and auto-converts loan amounts when switching currency", async () => {
    const user = userEvent.setup();
    render(<EmiCalculator />);

    await waitFor(() => {
      expect(screen.getByTestId("rates-status-badge")).toHaveTextContent(
        /live api/i
      );
    });

    await user.click(
      screen.getByRole("button", { name: /select country and currency/i })
    );

    const searchInput = screen.getByLabelText(/search countries or currencies/i);
    await user.type(searchInput, "Japan");

    await user.click(screen.getByRole("button", { name: /japan/i }));

    expect(screen.getByTestId("monthly-emi-value")).toHaveTextContent("¥");
    expect(screen.getByText(/1 usd = 150 jpy/i)).toBeInTheDocument();
  });

  it("updates EMI and displays prepayment savings banner when extra monthly payment is added", async () => {
    const user = userEvent.setup();
    render(<EmiCalculator />);

    expect(
      screen.queryByTestId("prepayment-savings-banner")
    ).not.toBeInTheDocument();

    const extraInput = screen.getByLabelText(/extra monthly payment/i);
    await user.clear(extraInput);
    await user.type(extraInput, "10000");

    expect(screen.getByTestId("prepayment-savings-banner")).toHaveTextContent(
      /prepayment saves/i
    );
    expect(screen.getByTestId("prepayment-savings-banner")).toHaveTextContent(
      /months faster payoff/i
    );
  });

  it("switches loan presets, tenure unit (Yr/Mo), and amortization view (Yearly/Monthly)", async () => {
    const user = userEvent.setup();
    render(<EmiCalculator />);

    await user.click(screen.getByRole("button", { name: /auto loan/i }));
    expect(screen.getByLabelText(/^loan tenure$/i)).toHaveValue(5);

    await user.click(screen.getByRole("button", { name: /^mo$/i }));
    expect(screen.getByLabelText(/^loan tenure$/i)).toHaveValue(60);

    await user.click(screen.getByRole("button", { name: /^monthly$/i }));
    expect(screen.getByText("Month 1")).toBeInTheDocument();
  });

  it("falls back gracefully when the live currency API request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Network error"))
    );

    render(<EmiCalculator />);

    await waitFor(() => {
      expect(
        screen.getByText(/using built-in offline rates/i)
      ).toBeInTheDocument();
    });
    expect(screen.getByTestId("monthly-emi-value")).toBeInTheDocument();
  });
});
