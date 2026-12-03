export interface CountryCurrency {
  countryCode: string; // ISO-2 e.g. "IN", "US"
  countryName: string;
  flag: string;
  currencyCode: string; // ISO-4217 e.g. "INR", "USD"
  currencyName: string;
  currencySymbol: string;
  rateFromUsd: number;
}

export interface CurrencyDataResponse {
  source: "live" | "fallback";
  ratesProvider: string;
  countriesProvider: string;
  updatedAt: string;
  base: "USD";
  rates: Record<string, number>;
  countries: CountryCurrency[];
}

export interface RawCountryEntry {
  name: string;
  currency: string;
  iso2: string;
}

export const FALLBACK_RATES_USD: Record<string, number> = {
  USD: 1,
  INR: 84.5,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 151.0,
  CAD: 1.39,
  AUD: 1.53,
  AED: 3.67,
  SAR: 3.75,
  SGD: 1.34,
  CHF: 0.88,
  CNY: 7.24,
  HKD: 7.78,
  NZD: 1.68,
  BRL: 5.75,
  MXN: 20.1,
  ZAR: 18.0,
  KRW: 1390,
  IDR: 15850,
  MYR: 4.45,
  THB: 34.4,
  PHP: 58.6,
  VND: 25400,
  PKR: 278,
  BDT: 119.5,
  LKR: 292,
  NPR: 135.2,
  PLN: 4.05,
  SEK: 10.8,
  NOK: 11.0,
  DKK: 6.88,
  TRY: 34.6,
  EGP: 49.3,
  NGN: 1650,
  KES: 129,
  ARS: 1010,
  CLP: 970,
  COP: 4380,
  ILS: 3.7,
  QAR: 3.64,
  KWD: 0.307,
  OMR: 0.385,
  BHD: 0.376,
  TWD: 32.5,
};

export const FALLBACK_RAW_COUNTRIES: readonly RawCountryEntry[] = [
  { name: "India", currency: "INR", iso2: "IN" },
  { name: "United States", currency: "USD", iso2: "US" },
  { name: "United Kingdom", currency: "GBP", iso2: "GB" },
  { name: "Germany", currency: "EUR", iso2: "DE" },
  { name: "France", currency: "EUR", iso2: "FR" },
  { name: "Italy", currency: "EUR", iso2: "IT" },
  { name: "Spain", currency: "EUR", iso2: "ES" },
  { name: "Netherlands", currency: "EUR", iso2: "NL" },
  { name: "Ireland", currency: "EUR", iso2: "IE" },
  { name: "Japan", currency: "JPY", iso2: "JP" },
  { name: "Canada", currency: "CAD", iso2: "CA" },
  { name: "Australia", currency: "AUD", iso2: "AU" },
  { name: "United Arab Emirates", currency: "AED", iso2: "AE" },
  { name: "Saudi Arabia", currency: "SAR", iso2: "SA" },
  { name: "Singapore", currency: "SGD", iso2: "SG" },
  { name: "Switzerland", currency: "CHF", iso2: "CH" },
  { name: "China", currency: "CNY", iso2: "CN" },
  { name: "Hong Kong", currency: "HKD", iso2: "HK" },
  { name: "New Zealand", currency: "NZD", iso2: "NZ" },
  { name: "Brazil", currency: "BRL", iso2: "BR" },
  { name: "Mexico", currency: "MXN", iso2: "MX" },
  { name: "South Africa", currency: "ZAR", iso2: "ZA" },
  { name: "South Korea", currency: "KRW", iso2: "KR" },
  { name: "Indonesia", currency: "IDR", iso2: "ID" },
  { name: "Malaysia", currency: "MYR", iso2: "MY" },
  { name: "Thailand", currency: "THB", iso2: "TH" },
  { name: "Philippines", currency: "PHP", iso2: "PH" },
  { name: "Vietnam", currency: "VND", iso2: "VN" },
  { name: "Pakistan", currency: "PKR", iso2: "PK" },
  { name: "Bangladesh", currency: "BDT", iso2: "BD" },
  { name: "Sri Lanka", currency: "LKR", iso2: "LK" },
  { name: "Nepal", currency: "NPR", iso2: "NP" },
  { name: "Poland", currency: "PLN", iso2: "PL" },
  { name: "Sweden", currency: "SEK", iso2: "SE" },
  { name: "Norway", currency: "NOK", iso2: "NO" },
  { name: "Denmark", currency: "DKK", iso2: "DK" },
  { name: "Turkey", currency: "TRY", iso2: "TR" },
  { name: "Egypt", currency: "EGP", iso2: "EG" },
  { name: "Nigeria", currency: "NGN", iso2: "NG" },
  { name: "Kenya", currency: "KES", iso2: "KE" },
  { name: "Argentina", currency: "ARS", iso2: "AR" },
  { name: "Chile", currency: "CLP", iso2: "CL" },
  { name: "Colombia", currency: "COP", iso2: "CO" },
  { name: "Israel", currency: "ILS", iso2: "IL" },
  { name: "Qatar", currency: "QAR", iso2: "QA" },
  { name: "Kuwait", currency: "KWD", iso2: "KW" },
  { name: "Oman", currency: "OMR", iso2: "OM" },
  { name: "Bahrain", currency: "BHD", iso2: "BH" },
  { name: "Taiwan", currency: "TWD", iso2: "TW" },
];

export const POPULAR_COUNTRY_CODES = [
  "IN",
  "US",
  "GB",
  "DE",
  "AE",
  "JP",
  "CA",
  "AU",
  "SG",
] as const;

let cachedDisplayNames: Intl.DisplayNames | null | undefined;

export function iso2ToFlag(iso2: string): string {
  const code = iso2.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return "🌐";
  return String.fromCodePoint(
    127397 + code.charCodeAt(0),
    127397 + code.charCodeAt(1)
  );
}

export function getCurrencyDisplayName(code: string): string {
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(normalized)) return normalized;

  try {
    if (cachedDisplayNames === undefined) {
      cachedDisplayNames =
        typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function"
          ? new Intl.DisplayNames(["en"], { type: "currency" })
          : null;
    }
    return cachedDisplayNames?.of(normalized) ?? normalized;
  } catch {
    return normalized;
  }
}

export function getCurrencySymbol(code: string): string {
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(normalized)) return normalized;

  try {
    const parts = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: normalized,
      currencyDisplay: "narrowSymbol",
    }).formatToParts(0);
    return parts.find((p) => p.type === "currency")?.value ?? normalized;
  } catch {
    return normalized;
  }
}

export function mergeCountriesWithRates(
  rawCountries: readonly RawCountryEntry[],
  rates: Record<string, number>
): CountryCurrency[] {
  const seen = new Set<string>();
  const result: CountryCurrency[] = [];

  for (const entry of rawCountries) {
    const iso2 = entry.iso2?.trim().toUpperCase();
    const currencyCode = entry.currency?.trim().toUpperCase();
    const countryName = entry.name?.trim();

    if (!iso2 || !/^[A-Z]{2}$/.test(iso2)) continue;
    if (!currencyCode || !/^[A-Z]{3}$/.test(currencyCode)) continue;
    if (!countryName) continue;
    if (seen.has(iso2)) continue;

    const rate = rates[currencyCode];
    if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) {
      continue;
    }

    seen.add(iso2);
    result.push({
      countryCode: iso2,
      countryName,
      flag: iso2ToFlag(iso2),
      currencyCode,
      currencyName: getCurrencyDisplayName(currencyCode),
      currencySymbol: getCurrencySymbol(currencyCode),
      rateFromUsd: rate,
    });
  }

  return result.sort((a, b) => a.countryName.localeCompare(b.countryName));
}

export function getFallbackCurrencyData(): CurrencyDataResponse {
  return {
    source: "fallback",
    ratesProvider: "Built-in fallback rates",
    countriesProvider: "Built-in fallback directory",
    updatedAt: "2026-12-03T00:00:00.000Z",
    base: "USD",
    rates: { ...FALLBACK_RATES_USD },
    countries: mergeCountriesWithRates(
      FALLBACK_RAW_COUNTRIES,
      FALLBACK_RATES_USD
    ),
  };
}

export function convertCurrencyAmount(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: Record<string, number>
): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();
  if (from === to) return amount;

  const fromRate = rates[from];
  const toRate = rates[to];
  if (
    typeof fromRate !== "number" ||
    typeof toRate !== "number" ||
    fromRate <= 0 ||
    toRate <= 0
  ) {
    return amount;
  }

  return (amount / fromRate) * toRate;
}

export function formatCurrencyAmount(
  amount: number,
  currencyCode: string,
  options?: { compact?: boolean; maximumFractionDigits?: number }
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const code = currencyCode.trim().toUpperCase();
  const locale = code === "INR" ? "en-IN" : "en-US";
  const maxDigits =
    options?.maximumFractionDigits ?? (options?.compact ? 1 : 0);

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      notation: options?.compact ? "compact" : "standard",
      maximumFractionDigits: maxDigits,
      minimumFractionDigits: 0,
    }).format(safeAmount);
  } catch {
    return `${code} ${safeAmount.toLocaleString("en-US", {
      maximumFractionDigits: maxDigits,
    })}`;
  }
}
