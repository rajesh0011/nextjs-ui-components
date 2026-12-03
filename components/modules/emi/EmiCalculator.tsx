"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRightLeft,
  CalendarClock,
  Check,
  ChevronDown,
  Download,
  Globe2,
  Percent,
  PiggyBank,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  POPULAR_COUNTRY_CODES,
  convertCurrencyAmount,
  formatCurrencyAmount,
  getFallbackCurrencyData,
  type CountryCurrency,
  type CurrencyDataResponse,
} from "@/lib/currency";
import {
  LOAN_PRESETS,
  buildAmortizationCsv,
  calculateEmi,
  getLoanPreset,
  roundTo,
} from "./emiCalculations";
import type { LoanPresetId, TenureUnit } from "./types";

const TONE_BADGE_STYLES = {
  emerald:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  sky: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  amber:
    "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  rose: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
} as const;

export function EmiCalculator() {
  const [currencyData, setCurrencyData] = useState<CurrencyDataResponse>(() =>
    getFallbackCurrencyData()
  );
  const [isLoadingRates, setIsLoadingRates] = useState(true);
  const [ratesError, setRatesError] = useState<string | null>(null);

  // Selected country/currency (defaults to India / INR, seamlessly switchable to any country)
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>("IN");
  const [autoConvertOnSwitch, setAutoConvertOnSwitch] = useState(true);
  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");

  // Loan inputs
  const [presetId, setPresetId] = useState<LoanPresetId>("home");
  const [principal, setPrincipal] = useState<number>(5_000_000);
  const [annualRate, setAnnualRate] = useState<number>(8.5);
  const [tenureValue, setTenureValue] = useState<number>(20);
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>("years");
  const [extraMonthlyPayment, setExtraMonthlyPayment] = useState<number>(0);
  const [monthlyIncome, setMonthlyIncome] = useState<number>(150_000);

  // Schedule view toggle
  const [scheduleView, setScheduleView] = useState<"yearly" | "monthly">(
    "yearly"
  );

  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchCurrencyPayload = useCallback(
    async (forceRefresh: boolean): Promise<CurrencyDataResponse> => {
      const url = forceRefresh
        ? "/api/currency-data?refresh=1"
        : "/api/currency-data";
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return (await response.json()) as CurrencyDataResponse;
    },
    []
  );

  useEffect(() => {
    let cancelled = false;

    fetchCurrencyPayload(false)
      .then((data) => {
        if (cancelled) return;
        if (data && Array.isArray(data.countries) && data.countries.length > 0) {
          setCurrencyData(data);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setRatesError("Using built-in offline rates (live API unreachable).");
      })
      .finally(() => {
        if (!cancelled) setIsLoadingRates(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchCurrencyPayload]);

  const handleRefreshRates = async () => {
    setIsLoadingRates(true);
    setRatesError(null);
    try {
      const data = await fetchCurrencyPayload(true);
      if (data && Array.isArray(data.countries) && data.countries.length > 0) {
        setCurrencyData(data);
      }
    } catch {
      setRatesError("Using built-in offline rates (live API unreachable).");
    } finally {
      setIsLoadingRates(false);
    }
  };

  // Close country selector on outside click or Escape
  useEffect(() => {
    if (!countryDropdownOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setCountryDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCountryDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [countryDropdownOpen]);

  const activeCountry: CountryCurrency = useMemo(() => {
    return (
      currencyData.countries.find(
        (c) => c.countryCode === selectedCountryCode
      ) ??
      currencyData.countries[0] ?? {
        countryCode: "US",
        countryName: "United States",
        flag: "🇺🇸",
        currencyCode: "USD",
        currencyName: "US Dollar",
        currencySymbol: "$",
        rateFromUsd: 1,
      }
    );
  }, [currencyData.countries, selectedCountryCode]);

  const popularCountries = useMemo(() => {
    return POPULAR_COUNTRY_CODES.map((code) =>
      currencyData.countries.find((c) => c.countryCode === code)
    ).filter((c): c is CountryCurrency => Boolean(c));
  }, [currencyData.countries]);

  const filteredCountries = useMemo(() => {
    const query = countrySearch.trim().toLowerCase();
    if (!query) return currencyData.countries;

    return currencyData.countries.filter(
      (c) =>
        c.countryName.toLowerCase().includes(query) ||
        c.currencyCode.toLowerCase().includes(query) ||
        c.currencyName.toLowerCase().includes(query) ||
        c.countryCode.toLowerCase().includes(query)
    );
  }, [currencyData.countries, countrySearch]);

  const handleSelectCountry = (nextCountry: CountryCurrency) => {
    if (
      autoConvertOnSwitch &&
      nextCountry.currencyCode !== activeCountry.currencyCode
    ) {
      const convertedPrincipal = Math.round(
        convertCurrencyAmount(
          principal,
          activeCountry.currencyCode,
          nextCountry.currencyCode,
          currencyData.rates
        )
      );
      const convertedExtra = Math.round(
        convertCurrencyAmount(
          extraMonthlyPayment,
          activeCountry.currencyCode,
          nextCountry.currencyCode,
          currencyData.rates
        )
      );
      const convertedIncome = Math.round(
        convertCurrencyAmount(
          monthlyIncome,
          activeCountry.currencyCode,
          nextCountry.currencyCode,
          currencyData.rates
        )
      );

      setPrincipal(Math.max(100, convertedPrincipal));
      setExtraMonthlyPayment(Math.max(0, convertedExtra));
      setMonthlyIncome(Math.max(0, convertedIncome));
    }

    setSelectedCountryCode(nextCountry.countryCode);
    setCountryDropdownOpen(false);
    setCountrySearch("");
  };

  const handleApplyPreset = (id: LoanPresetId) => {
    const preset = getLoanPreset(id);
    setPresetId(id);

    const convertedPrincipal = Math.round(
      convertCurrencyAmount(
        preset.defaultPrincipalUsd,
        "USD",
        activeCountry.currencyCode,
        currencyData.rates
      )
    );

    // Round cleanly to nearest sensible magnitude
    const magnitude =
      convertedPrincipal >= 1_000_000
        ? 50_000
        : convertedPrincipal >= 100_000
          ? 5_000
          : convertedPrincipal >= 10_000
            ? 500
            : 100;

    setPrincipal(
      Math.max(magnitude, Math.round(convertedPrincipal / magnitude) * magnitude)
    );
    setAnnualRate(preset.defaultAnnualRate);
    setTenureUnit("years");
    setTenureValue(preset.defaultTenureYears);
    setExtraMonthlyPayment(0);
  };

  const handleTenureUnitChange = (nextUnit: TenureUnit) => {
    if (nextUnit === tenureUnit) return;
    if (nextUnit === "months") {
      setTenureValue(Math.max(1, Math.round(tenureValue * 12)));
    } else {
      setTenureValue(Math.max(1, Math.round(tenureValue / 12)));
    }
    setTenureUnit(nextUnit);
  };

  // Dynamic principal slider bounds scaled cleanly to the selected currency
  const principalBounds = useMemo(() => {
    const rate = activeCountry.rateFromUsd || 1;
    const min = Math.max(100, Math.round((1_000 * rate) / 100) * 100);
    const max = Math.max(min * 20, Math.round((1_000_000 * rate) / 1000) * 1000);
    const step = Math.max(100, Math.round((max / 200) / 100) * 100);
    return { min, max: Math.max(max, principal), step };
  }, [activeCountry.rateFromUsd, principal]);

  const activePreset = getLoanPreset(presetId);
  const maxTenure =
    tenureUnit === "years"
      ? activePreset.maxTenureYears
      : activePreset.maxTenureYears * 12;

  const summary = useMemo(
    () =>
      calculateEmi({
        principal,
        annualRate,
        tenureValue,
        tenureUnit,
        extraMonthlyPayment,
        monthlyIncome,
        presetId,
      }),
    [
      principal,
      annualRate,
      tenureValue,
      tenureUnit,
      extraMonthlyPayment,
      monthlyIncome,
      presetId,
    ]
  );

  const usdEquivalentEmi = useMemo(() => {
    if (activeCountry.currencyCode === "USD") return null;
    return convertCurrencyAmount(
      summary.monthlyEmi,
      activeCountry.currencyCode,
      "USD",
      currencyData.rates
    );
  }, [activeCountry.currencyCode, summary.monthlyEmi, currencyData.rates]);

  const handleExportCsv = () => {
    const csv = buildAmortizationCsv(
      summary.yearlySchedule,
      activeCountry.currencyCode
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `emi-schedule-${activeCountry.currencyCode.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // SVG Donut ring geometry
  const donutRadius = 64;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const principalArc = (summary.principalPercent / 100) * donutCircumference;
  const interestArc = donutCircumference - principalArc;

  const formatMoney = (amount: number, compact = false) =>
    formatCurrencyAmount(amount, activeCountry.currencyCode, { compact });

  return (
    <div className="space-y-6">
      {/* Top Global Country & Currency Bar */}
      <section
        aria-label="Country and currency settings"
        className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            {/* Searchable Country Dropdown */}
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={countryDropdownOpen}
                aria-label="Select country and currency"
                onClick={() => setCountryDropdownOpen((open) => !open)}
                className="inline-flex min-w-[260px] items-center justify-between gap-3 rounded-xl border border-border bg-background px-3.5 py-2.5 text-left text-sm font-semibold text-foreground shadow-xs transition-colors hover:border-accent/50 focus-visible:outline-2 focus-visible:outline-accent cursor-pointer"
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span className="text-lg leading-none" aria-hidden="true">
                    {activeCountry.flag}
                  </span>
                  <span className="truncate">{activeCountry.countryName}</span>
                  <span className="rounded-md bg-surface-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                    {activeCountry.currencyCode} ({activeCountry.currencySymbol})
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                    countryDropdownOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {countryDropdownOpen && (
                <div className="absolute left-0 z-30 mt-2 w-80 overflow-hidden rounded-2xl border border-border bg-surface shadow-xl sm:w-96">
                  <div className="border-b border-border p-3">
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={countrySearch}
                        onChange={(e) => setCountrySearch(e.target.value)}
                        placeholder={`Search ${currencyData.countries.length} countries or currencies...`}
                        aria-label="Search countries or currencies"
                        autoFocus
                        className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-accent"
                      />
                    </div>
                  </div>

                  <ul
                    role="listbox"
                    aria-label="Countries and currencies"
                    className="max-h-72 overflow-y-auto p-1.5"
                  >
                    {filteredCountries.length === 0 ? (
                      <li className="px-3 py-6 text-center text-xs text-muted-foreground">
                        No country or currency matched &ldquo;{countrySearch}
                        &rdquo;.
                      </li>
                    ) : (
                      filteredCountries.map((country) => {
                        const isSelected =
                          country.countryCode === activeCountry.countryCode;
                        return (
                          <li key={country.countryCode} role="option" aria-selected={isSelected}>
                            <button
                              type="button"
                              onClick={() => handleSelectCountry(country)}
                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-accent/10 font-semibold text-accent"
                                  : "text-foreground hover:bg-surface-muted"
                              }`}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <span className="text-base" aria-hidden="true">
                                  {country.flag}
                                </span>
                                <span className="truncate">
                                  {country.countryName}
                                  <span className="ml-1.5 text-muted-foreground font-normal">
                                    {country.currencyName}
                                  </span>
                                </span>
                              </span>
                              <span className="flex items-center gap-1.5 shrink-0 font-mono text-[11px] text-muted-foreground">
                                {country.currencyCode}
                                {isSelected && (
                                  <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                                )}
                              </span>
                            </button>
                          </li>
                        );
                      })
                    )}
                  </ul>
                </div>
              )}
            </div>

            {/* Exchange Rate Info & Live Status */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                data-testid="rates-status-badge"
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${
                  currencyData.source === "live"
                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                }`}
              >
                <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                {isLoadingRates
                  ? "Syncing live rates..."
                  : currencyData.source === "live"
                    ? `Live API • ${currencyData.countries.length} Countries`
                    : `Fallback • ${currencyData.countries.length} Countries`}
              </span>

              <span className="rounded-full border border-border bg-surface-muted px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
                1 USD = {roundTo(activeCountry.rateFromUsd, 2)}{" "}
                {activeCountry.currencyCode}
              </span>

              <button
                type="button"
                onClick={() => void handleRefreshRates()}
                disabled={isLoadingRates}
                aria-label="Refresh live exchange rates"
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isLoadingRates ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                Refresh
              </button>
            </div>
          </div>

          {/* Auto-convert toggle */}
          <label className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoConvertOnSwitch}
              onChange={(e) => setAutoConvertOnSwitch(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-indigo-600"
            />
            <ArrowRightLeft className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            Auto-convert amounts on currency switch
          </label>
        </div>

        {ratesError && (
          <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
            {ratesError}
          </p>
        )}

        {/* Quick Popular Countries Row */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-3.5">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Quick Select:
          </span>
          {popularCountries.map((country) => {
            const active = country.countryCode === activeCountry.countryCode;
            return (
              <button
                key={country.countryCode}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectCountry(country)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-accent bg-accent text-accent-foreground shadow-xs"
                    : "border-border bg-background text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                }`}
              >
                <span aria-hidden="true">{country.flag}</span>
                <span>{country.currencyCode}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Loan Presets Row */}
      <div
        role="group"
        aria-label="Loan presets"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {LOAN_PRESETS.map((preset) => {
          const selected = presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={selected}
              onClick={() => handleApplyPreset(preset.id)}
              className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                selected
                  ? "border-accent bg-accent/8 ring-2 ring-accent/15 shadow-xs"
                  : "border-border bg-surface hover:border-accent/40 hover:bg-surface-muted/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-foreground">
                  {preset.label}
                </span>
                <span className="rounded-full bg-surface-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
                  ~{preset.defaultAnnualRate}%
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {preset.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Main Split Grid: Controls (Left) + Results & Analytics (Right) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Loan Inputs */}
        <section
          aria-labelledby="emi-inputs-heading"
          className="space-y-5 rounded-2xl border border-border bg-surface p-6 shadow-sm lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2
              id="emi-inputs-heading"
              className="text-base font-bold text-foreground"
            >
              Loan Parameters
            </h2>
            <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              {activeCountry.currencyCode} ({activeCountry.currencySymbol})
            </span>
          </div>

          {/* Loan Principal */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="emi-principal-input"
                className="text-xs font-semibold text-foreground"
              >
                Loan Amount
              </label>
              <div className="flex items-center gap-1.5 rounded-xl border border-border bg-background px-2.5 py-1.5 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                <span className="text-xs font-semibold text-muted-foreground">
                  {activeCountry.currencySymbol}
                </span>
                <input
                  id="emi-principal-input"
                  type="number"
                  min={100}
                  step={principalBounds.step}
                  value={principal}
                  onChange={(e) =>
                    setPrincipal(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-28 bg-transparent text-right font-mono text-sm font-bold text-foreground outline-none"
                />
              </div>
            </div>
            <input
              type="range"
              aria-label="Loan amount slider"
              min={principalBounds.min}
              max={principalBounds.max}
              step={principalBounds.step}
              value={Math.min(principalBounds.max, Math.max(principalBounds.min, principal))}
              onChange={(e) => setPrincipal(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-medium text-muted-foreground">
              <span>{formatMoney(principalBounds.min, true)}</span>
              <span className="font-semibold text-foreground">
                {formatMoney(principal)}
              </span>
              <span>{formatMoney(principalBounds.max, true)}</span>
            </div>
          </div>

          {/* Interest Rate (% p.a.) */}
          <div className="space-y-2 border-t border-border/70 pt-4">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="emi-rate-input"
                className="text-xs font-semibold text-foreground"
              >
                Interest Rate (% per annum)
              </label>
              <div className="flex items-center gap-1 rounded-xl border border-border bg-background px-2.5 py-1.5 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                <input
                  id="emi-rate-input"
                  type="number"
                  min={0}
                  max={40}
                  step={0.1}
                  value={annualRate}
                  onChange={(e) =>
                    setAnnualRate(
                      Math.min(40, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  className="w-16 bg-transparent text-right font-mono text-sm font-bold text-foreground outline-none"
                />
                <span className="text-xs font-semibold text-muted-foreground">
                  %
                </span>
              </div>
            </div>
            <input
              type="range"
              aria-label="Interest rate slider"
              min={0}
              max={30}
              step={0.05}
              value={Math.min(30, annualRate)}
              onChange={(e) => setAnnualRate(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Monthly rate: {summary.monthlyRatePercent}%</span>
              <span
                className={`rounded-full border px-2 py-0.5 font-semibold ${
                  TONE_BADGE_STYLES[summary.ratePercentile.tone]
                }`}
              >
                P{summary.ratePercentile.percentile} •{" "}
                {summary.ratePercentile.label}
              </span>
            </div>
          </div>

          {/* Loan Tenure */}
          <div className="space-y-2 border-t border-border/70 pt-4">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="emi-tenure-input"
                className="text-xs font-semibold text-foreground"
              >
                Loan Tenure
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="emi-tenure-input"
                  type="number"
                  min={1}
                  max={maxTenure}
                  value={tenureValue}
                  onChange={(e) =>
                    setTenureValue(
                      Math.min(maxTenure, Math.max(1, Number(e.target.value) || 1))
                    )
                  }
                  className="w-20 rounded-xl border border-border bg-background px-2.5 py-1.5 text-right font-mono text-sm font-bold text-foreground outline-none focus:border-accent"
                />
                <div
                  role="group"
                  aria-label="Tenure unit"
                  className="inline-flex rounded-xl border border-border bg-surface-muted p-0.5"
                >
                  {(["years", "months"] as const).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      aria-pressed={tenureUnit === unit}
                      onClick={() => handleTenureUnitChange(unit)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                        tenureUnit === unit
                          ? "bg-surface text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {unit === "years" ? "Yr" : "Mo"}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <input
              type="range"
              aria-label="Loan tenure slider"
              min={1}
              max={maxTenure}
              step={1}
              value={Math.min(maxTenure, tenureValue)}
              onChange={(e) => setTenureValue(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>1 {tenureUnit === "years" ? "Year" : "Month"}</span>
              <span>{summary.scheduledMonths} total EMIs</span>
              <span>
                {maxTenure} {tenureUnit === "years" ? "Years" : "Months"}
              </span>
            </div>
          </div>

          {/* Optional Advanced Controls: Prepayment & Monthly Income */}
          <div className="space-y-3 border-t border-border/70 pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Percentile &amp; Prepayment Boosters (Optional)
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="emi-extra-payment"
                  className="block text-xs font-semibold text-foreground"
                >
                  Extra Monthly Payment
                </label>
                <div className="mt-1 flex items-center gap-1.5 rounded-xl border border-border bg-background px-2.5 py-2 focus-within:border-accent">
                  <span className="text-xs text-muted-foreground">
                    {activeCountry.currencySymbol}
                  </span>
                  <input
                    id="emi-extra-payment"
                    type="number"
                    min={0}
                    step={500}
                    value={extraMonthlyPayment}
                    onChange={(e) =>
                      setExtraMonthlyPayment(
                        Math.max(0, Number(e.target.value) || 0)
                      )
                    }
                    className="w-full bg-transparent font-mono text-sm font-semibold text-foreground outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="emi-monthly-income"
                  className="block text-xs font-semibold text-foreground"
                >
                  Monthly Net Income
                </label>
                <div className="mt-1 flex items-center gap-1.5 rounded-xl border border-border bg-background px-2.5 py-2 focus-within:border-accent">
                  <span className="text-xs text-muted-foreground">
                    {activeCountry.currencySymbol}
                  </span>
                  <input
                    id="emi-monthly-income"
                    type="number"
                    min={0}
                    step={1000}
                    value={monthlyIncome}
                    onChange={(e) =>
                      setMonthlyIncome(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full bg-transparent font-mono text-sm font-semibold text-foreground outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Hero Monthly EMI, Breakdown Donut & Percentile Analytics */}
        <section
          aria-label="EMI calculation results and percentile analytics"
          className="space-y-5 lg:col-span-7"
        >
          {/* Hero EMI Banner */}
          <div className="relative overflow-hidden rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-600 via-indigo-600 to-teal-600 p-6 text-white shadow-md">
            <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
                  Monthly EMI ({activeCountry.countryName})
                </p>
                <p
                  data-testid="monthly-emi-value"
                  className="mt-2 font-mono text-3xl font-extrabold tracking-tight sm:text-4xl"
                >
                  {formatMoney(summary.monthlyEmi)}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-indigo-100">
                  {usdEquivalentEmi !== null && (
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono">
                      ≈ {formatCurrencyAmount(usdEquivalentEmi, "USD")}/mo USD
                    </span>
                  )}
                  {extraMonthlyPayment > 0 && (
                    <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 font-medium text-emerald-100">
                      With extra: {formatMoney(summary.effectiveMonthlyPayment)}/mo
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-black/15 p-3.5 text-xs backdrop-blur-xs">
                <div>
                  <span className="text-indigo-100/80">Total Interest</span>
                  <p
                    data-testid="total-interest-value"
                    className="mt-0.5 font-mono text-sm font-bold"
                  >
                    {formatMoney(summary.totalInterest)}
                  </p>
                </div>
                <div>
                  <span className="text-indigo-100/80">Total Payable</span>
                  <p
                    data-testid="total-payment-value"
                    className="mt-0.5 font-mono text-sm font-bold"
                  >
                    {formatMoney(summary.totalPayment)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Prepayment Savings Callout */}
          {summary.interestSaved > 0 && (
            <div
              data-testid="prepayment-savings-banner"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3.5 text-sm"
            >
              <div className="flex items-center gap-2.5 font-semibold text-emerald-700 dark:text-emerald-300">
                <PiggyBank className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>
                  Prepayment saves{" "}
                  <strong>{formatMoney(summary.interestSaved)}</strong> (
                  {summary.interestSavedPercent}% less interest)
                </span>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-200">
                {summary.monthsSaved} months faster payoff
              </span>
            </div>
          )}

          {/* Breakdown Donut + Key Percentage Metrics */}
          <div className="grid gap-5 md:grid-cols-2">
            {/* Visual Principal vs Interest Ring */}
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-foreground">
                  Principal vs. Interest Split
                </h3>
                <Percent className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </div>

              <div className="mt-4 flex items-center gap-5">
                <div className="relative h-36 w-36 shrink-0">
                  <svg
                    viewBox="0 0 160 160"
                    className="h-full w-full -rotate-90"
                    role="img"
                    aria-label={`Principal ${summary.principalPercent} percent, Interest ${summary.interestPercent} percent`}
                  >
                    <circle
                      cx="80"
                      cy="80"
                      r={donutRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="16"
                      className="text-amber-500/85"
                    />
                    <circle
                      cx="80"
                      cy="80"
                      r={donutRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="16"
                      strokeDasharray={`${principalArc} ${interestArc}`}
                      strokeLinecap="round"
                      className="text-indigo-500 transition-all duration-300"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-mono text-lg font-extrabold text-foreground">
                      {summary.principalPercent}%
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Principal
                    </span>
                  </div>
                </div>

                <div className="flex-1 space-y-3 text-xs">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                        <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
                        Principal
                      </span>
                      <span className="font-mono font-bold text-foreground">
                        {summary.principalPercent}%
                      </span>
                    </div>
                    <p className="mt-0.5 pl-4 font-mono text-muted-foreground">
                      {formatMoney(summary.principal)}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                        Interest
                      </span>
                      <span className="font-mono font-bold text-foreground">
                        {summary.interestPercent}%
                      </span>
                    </div>
                    <p className="mt-0.5 pl-4 font-mono text-muted-foreground">
                      {formatMoney(summary.totalInterest)}
                    </p>
                  </div>

                  <div className="border-t border-border/70 pt-2">
                    <span className="text-[11px] text-muted-foreground">
                      Interest-to-Principal Ratio:{" "}
                    </span>
                    <strong className="font-mono text-foreground">
                      {summary.interestToPrincipalPercent}%
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Rate Percentile + Income Affordability (DTI %) */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
              {/* Interest Rate Benchmark Percentile */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                    <TrendingUp className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                    Rate Percentile Benchmark
                  </h3>
                  <span
                    data-testid="rate-percentile-badge"
                    className={`rounded-full border px-2 py-0.5 font-mono text-[11px] font-bold ${
                      TONE_BADGE_STYLES[summary.ratePercentile.tone]
                    }`}
                  >
                    {summary.ratePercentile.percentile}th %ile
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  For a <strong>{activePreset.label}</strong>, {annualRate}% is
                  lower than{" "}
                  <strong>{summary.ratePercentile.betterThanPercent}%</strong>{" "}
                  of typical market rates ({summary.ratePercentile.label}).
                </p>
                <div className="mt-2.5">
                  <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500">
                    <div
                      className="absolute top-0 h-full w-1.5 -translate-x-1/2 rounded-full bg-white ring-2 ring-slate-900"
                      style={{ left: `${summary.ratePercentile.percentile}%` }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[10px] font-medium text-muted-foreground">
                    <span>1st (Lowest)</span>
                    <span>50th (Median)</span>
                    <span>99th (Highest)</span>
                  </div>
                </div>
              </div>

              {/* DTI Affordability % */}
              <div className="border-t border-border/70 pt-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Wallet className="h-3.5 w-3.5 text-teal-500" aria-hidden="true" />
                    EMI-to-Income Ratio (DTI %)
                  </span>
                  {summary.dti ? (
                    <span
                      data-testid="dti-status-badge"
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        TONE_BADGE_STYLES[summary.dti.tone]
                      }`}
                    >
                      {summary.dti.dtiPercent}% • {summary.dti.status}
                    </span>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">
                      Enter monthly income
                    </span>
                  )}
                </div>
                {summary.dti && (
                  <div className="mt-2 space-y-1.5">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          summary.dti.tone === "emerald"
                            ? "bg-emerald-500"
                            : summary.dti.tone === "amber"
                              ? "bg-amber-500"
                              : "bg-rose-500"
                        }`}
                        style={{
                          width: `${Math.min(100, summary.dti.dtiPercent)}%`,
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Remaining monthly income after EMI:{" "}
                      <strong className="font-mono text-foreground">
                        {formatMoney(summary.dti.remainingIncome)}
                      </strong>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Repayment Principal Percentile Milestones */}
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                  <Sparkles className="h-4 w-4 text-teal-500" aria-hidden="true" />
                  Principal Payoff Percentile Milestones
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Because early EMIs are interest-heavy, track exactly when you
                  reach each principal payoff percentile.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                {summary.actualMonths} months total
              </span>
            </div>

            <div
              data-testid="percentile-milestones"
              className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5"
            >
              {summary.milestones.map((m) => (
                <div
                  key={m.percentile}
                  className="rounded-xl border border-border bg-background p-3 text-center"
                >
                  <span className="inline-block rounded-full bg-indigo-500/10 px-2 py-0.5 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                    P{m.percentile}
                  </span>
                  <p className="mt-2 font-mono text-xs font-bold text-foreground">
                    Mo {m.month}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Yr {m.year}, M{m.monthInYear}
                  </p>
                  <p className="mt-1 text-[10px] font-medium text-muted-foreground">
                    {m.tenureElapsedPercent}% tenure
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Full-Width Amortization Schedule */}
      <section
        aria-labelledby="amortization-heading"
        className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="amortization-heading"
              className="text-base font-bold text-foreground"
            >
              Amortization Schedule
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Detailed principal, interest, ending balance, and cumulative
              payoff percentile per period.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Amortization view"
              className="inline-flex rounded-xl border border-border bg-surface-muted p-0.5"
            >
              {(["yearly", "monthly"] as const).map((view) => (
                <button
                  key={view}
                  type="button"
                  aria-pressed={scheduleView === view}
                  onClick={() => setScheduleView(view)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    scheduleView === view
                      ? "bg-surface text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {view}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-muted/70 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">
                  {scheduleView === "yearly" ? "Year" : "Month"}
                </th>
                <th className="px-4 py-3 text-right">Principal</th>
                <th className="px-4 py-3 text-right">Interest</th>
                <th className="px-4 py-3 text-right">Total Payment</th>
                <th className="px-4 py-3 text-right">Remaining Balance</th>
                <th className="px-4 py-3">Payoff Percentile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {scheduleView === "yearly"
                ? summary.yearlySchedule.map((row) => (
                    <tr
                      key={row.year}
                      className="transition-colors hover:bg-surface-muted/40"
                    >
                      <td className="px-4 py-3 font-semibold text-foreground">
                        Year {row.year}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-indigo-600 dark:text-indigo-300">
                        {formatMoney(row.principalPaid)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-amber-600 dark:text-amber-300">
                        {formatMoney(row.interestPaid)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-foreground">
                        {formatMoney(row.totalPaid)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                        {formatMoney(row.endingBalance)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-surface-muted">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-teal-500"
                              style={{
                                width: `${Math.min(100, row.cumulativePrincipalPercent)}%`,
                              }}
                            />
                          </div>
                          <span className="font-mono text-[11px] font-semibold text-foreground">
                            {row.cumulativePrincipalPercent}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))
                : summary.monthlySchedule.slice(0, 120).map((row) => (
                    <tr
                      key={row.month}
                      className="transition-colors hover:bg-surface-muted/40"
                    >
                      <td className="px-4 py-2.5 font-semibold text-foreground">
                        Month {row.month}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-indigo-600 dark:text-indigo-300">
                        {formatMoney(row.principalPaid)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-amber-600 dark:text-amber-300">
                        {formatMoney(row.interestPaid)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold text-foreground">
                        {formatMoney(row.payment)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">
                        {formatMoney(row.remainingBalance)}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-surface-muted">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-teal-500"
                              style={{
                                width: `${Math.min(100, row.cumulativePrincipalPercent)}%`,
                              }}
                            />
                          </div>
                          <span className="font-mono text-[11px] font-semibold text-foreground">
                            {row.cumulativePrincipalPercent}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>

        {scheduleView === "monthly" && summary.monthlySchedule.length > 120 && (
          <p className="mt-2.5 text-xs text-muted-foreground">
            Showing first 120 months out of {summary.monthlySchedule.length}{" "}
            total months. Switch to Yearly view or Export CSV for the full
            summary.
          </p>
        )}
      </section>
    </div>
  );
}
