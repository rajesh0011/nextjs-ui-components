import type { NextRequest } from "next/server";
import {
  FALLBACK_RATES_USD,
  FALLBACK_RAW_COUNTRIES,
  mergeCountriesWithRates,
  type CurrencyDataResponse,
  type RawCountryEntry,
} from "@/lib/currency";

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

let cachedPayload: { data: CurrencyDataResponse; expiresAt: number } | null =
  null;

async function fetchLiveRates(): Promise<{
  rates: Record<string, number>;
  provider: string;
  updatedAt: string;
  isLive: boolean;
}> {
  // Primary free no-key API: ExchangeRate-API Open Access
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (res.ok) {
      const json = (await res.json()) as {
        result?: string;
        rates?: Record<string, number>;
        time_last_update_utc?: string;
      };
      if (
        json.result === "success" &&
        json.rates &&
        Object.keys(json.rates).length > 50
      ) {
        return {
          rates: { ...FALLBACK_RATES_USD, ...json.rates, USD: 1 },
          provider: "ExchangeRate-API (Open Access)",
          updatedAt: json.time_last_update_utc ?? new Date().toISOString(),
          isLive: true,
        };
      }
    }
  } catch {
    // Fall through to backup CDN currency API
  }

  // Backup free CDN API: fawazahmed0 currency-api on jsDelivr
  try {
    const res = await fetch(
      "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json",
      {
        signal: AbortSignal.timeout(5000),
        cache: "no-store",
      }
    );
    if (res.ok) {
      const json = (await res.json()) as {
        date?: string;
        usd?: Record<string, number>;
      };
      if (json.usd && Object.keys(json.usd).length > 50) {
        const upperRates: Record<string, number> = { ...FALLBACK_RATES_USD };
        for (const [k, v] of Object.entries(json.usd)) {
          if (typeof v === "number" && Number.isFinite(v) && v > 0) {
            upperRates[k.toUpperCase()] = v;
          }
        }
        upperRates.USD = 1;
        return {
          rates: upperRates,
          provider: "Currency API (jsDelivr CDN)",
          updatedAt: json.date ?? new Date().toISOString(),
          isLive: true,
        };
      }
    }
  } catch {
    // Fall through to built-in fallback rates
  }

  return {
    rates: { ...FALLBACK_RATES_USD },
    provider: "Built-in fallback rates",
    updatedAt: new Date().toISOString(),
    isLive: false,
  };
}

async function fetchAllCountries(): Promise<{
  countries: readonly RawCountryEntry[];
  provider: string;
  isLive: boolean;
}> {
  try {
    const res = await fetch(
      "https://countriesnow.space/api/v0.1/countries/currency",
      {
        signal: AbortSignal.timeout(5000),
        cache: "no-store",
      }
    );
    if (res.ok) {
      const json = (await res.json()) as {
        error?: boolean;
        data?: Array<{ name?: string; currency?: string; iso2?: string }>;
      };
      if (!json.error && Array.isArray(json.data) && json.data.length > 50) {
        const normalized: RawCountryEntry[] = json.data
          .filter(
            (c): c is { name: string; currency: string; iso2: string } =>
              Boolean(c.name && c.currency && c.iso2)
          )
          .map((c) => ({
            name: c.name,
            currency: c.currency,
            iso2: c.iso2,
          }));

        // Ensure fallback major countries are always present if missing
        const merged = [...normalized, ...FALLBACK_RAW_COUNTRIES];
        return {
          countries: merged,
          provider: "CountriesNow API",
          isLive: true,
        };
      }
    }
  } catch {
    // Fall through to built-in directory
  }

  return {
    countries: FALLBACK_RAW_COUNTRIES,
    provider: "Built-in fallback directory",
    isLive: false,
  };
}

export async function GET(request: NextRequest) {
  const forceRefresh = request.nextUrl.searchParams.get("refresh") === "1";

  if (!forceRefresh && cachedPayload && Date.now() < cachedPayload.expiresAt) {
    return Response.json(cachedPayload.data, {
      headers: {
        "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
      },
    });
  }

  const [ratesResult, countriesResult] = await Promise.all([
    fetchLiveRates(),
    fetchAllCountries(),
  ]);

  const countries = mergeCountriesWithRates(
    countriesResult.countries,
    ratesResult.rates
  );

  const payload: CurrencyDataResponse = {
    source: ratesResult.isLive ? "live" : "fallback",
    ratesProvider: ratesResult.provider,
    countriesProvider: countriesResult.provider,
    updatedAt: ratesResult.updatedAt,
    base: "USD",
    rates: ratesResult.rates,
    countries,
  };

  cachedPayload = {
    data: payload,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };

  return Response.json(payload, {
    headers: {
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
    },
  });
}
