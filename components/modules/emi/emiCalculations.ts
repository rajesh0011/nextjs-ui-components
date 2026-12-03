import type {
  AmortizationMonthRow,
  AmortizationYearRow,
  DtiAnalysis,
  EmiInput,
  EmiSummary,
  LoanPreset,
  LoanPresetId,
  RatePercentileInfo,
  RepaymentPercentileMilestone,
} from "./types";

export const LOAN_PRESETS: readonly LoanPreset[] = [
  {
    id: "home",
    label: "Home Loan",
    description: "Long-term mortgage financing",
    defaultPrincipalUsd: 250_000,
    defaultAnnualRate: 7.25,
    defaultTenureYears: 20,
    maxTenureYears: 35,
    benchmarkRange: { low: 5.5, median: 7.5, high: 10.5 },
  },
  {
    id: "car",
    label: "Auto Loan",
    description: "Vehicle purchase financing",
    defaultPrincipalUsd: 30_000,
    defaultAnnualRate: 8.5,
    defaultTenureYears: 5,
    maxTenureYears: 10,
    benchmarkRange: { low: 5.5, median: 8.5, high: 13.0 },
  },
  {
    id: "personal",
    label: "Personal Loan",
    description: "Unsecured multi-purpose loan",
    defaultPrincipalUsd: 15_000,
    defaultAnnualRate: 11.5,
    defaultTenureYears: 3,
    maxTenureYears: 10,
    benchmarkRange: { low: 8.0, median: 12.0, high: 20.0 },
  },
  {
    id: "education",
    label: "Education Loan",
    description: "Tuition & higher-studies financing",
    defaultPrincipalUsd: 40_000,
    defaultAnnualRate: 9.0,
    defaultTenureYears: 10,
    maxTenureYears: 20,
    benchmarkRange: { low: 6.5, median: 9.5, high: 14.0 },
  },
];

export function getLoanPreset(id: LoanPresetId): LoanPreset {
  return LOAN_PRESETS.find((preset) => preset.id === id) ?? LOAN_PRESETS[0];
}

export function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function computeBaseMonthlyEmi(
  principal: number,
  annualRate: number,
  totalMonths: number
): number {
  if (principal <= 0 || totalMonths <= 0) return 0;
  if (annualRate <= 0) {
    return principal / totalMonths;
  }

  const monthlyRate = annualRate / 12 / 100;
  const factor = (1 + monthlyRate) ** totalMonths;
  return (principal * monthlyRate * factor) / (factor - 1);
}

export function calculateRatePercentile(
  annualRate: number,
  presetId: LoanPresetId = "home"
): RatePercentileInfo {
  const { low, median, high } = getLoanPreset(presetId).benchmarkRange;

  let percentile: number;
  if (annualRate <= low) {
    const ratio = low > 0 ? Math.max(0, annualRate / low) : 0;
    percentile = Math.max(1, Math.round(1 + ratio * 9));
  } else if (annualRate <= median) {
    const ratio = (annualRate - low) / Math.max(0.01, median - low);
    percentile = Math.round(10 + ratio * 40);
  } else if (annualRate <= high) {
    const ratio = (annualRate - median) / Math.max(0.01, high - median);
    percentile = Math.round(50 + ratio * 40);
  } else {
    const overflow = Math.min(1, (annualRate - high) / Math.max(1, high));
    percentile = Math.min(99, Math.round(90 + overflow * 9));
  }

  const clamped = Math.max(1, Math.min(99, percentile));
  const betterThanPercent = 100 - clamped;

  if (clamped <= 25) {
    return {
      percentile: clamped,
      betterThanPercent,
      label: "Top-tier rate",
      tone: "emerald",
    };
  }
  if (clamped <= 55) {
    return {
      percentile: clamped,
      betterThanPercent,
      label: "Competitive rate",
      tone: "sky",
    };
  }
  if (clamped <= 78) {
    return {
      percentile: clamped,
      betterThanPercent,
      label: "Market average",
      tone: "amber",
    };
  }
  return {
    percentile: clamped,
    betterThanPercent,
    label: "Above average",
    tone: "rose",
  };
}

export function calculateDtiAnalysis(
  monthlyPayment: number,
  monthlyIncome?: number
): DtiAnalysis | null {
  if (!monthlyIncome || !Number.isFinite(monthlyIncome) || monthlyIncome <= 0) {
    return null;
  }

  const dtiPercent = roundTo((monthlyPayment / monthlyIncome) * 100, 1);
  const remainingIncome = Math.max(0, monthlyIncome - monthlyPayment);

  if (dtiPercent <= 30) {
    return {
      dtiPercent,
      status: "Comfortable",
      tone: "emerald",
      remainingIncome,
    };
  }
  if (dtiPercent <= 45) {
    return {
      dtiPercent,
      status: "Moderate",
      tone: "amber",
      remainingIncome,
    };
  }
  return {
    dtiPercent,
    status: "Stretched",
    tone: "rose",
    remainingIncome,
  };
}

function buildSchedule(
  principal: number,
  annualRate: number,
  scheduledMonths: number,
  baseEmi: number,
  extraMonthlyPayment: number
): AmortizationMonthRow[] {
  const rows: AmortizationMonthRow[] = [];
  const monthlyRate = annualRate > 0 ? annualRate / 12 / 100 : 0;

  let balance = principal;
  let cumulativePrincipal = 0;
  let cumulativeInterest = 0;

  for (let month = 1; month <= scheduledMonths && balance > 0.005; month++) {
    const interestPaid = balance * monthlyRate;
    const plannedPrincipal =
      month === scheduledMonths
        ? balance
        : Math.max(0, baseEmi - interestPaid);
    const totalPrincipalAttempt = plannedPrincipal + Math.max(0, extraMonthlyPayment);
    const actualPrincipalPaid = Math.min(balance, totalPrincipalAttempt);
    const extraPaid = Math.max(0, actualPrincipalPaid - Math.min(balance, plannedPrincipal));
    const payment = actualPrincipalPaid + interestPaid;

    balance = Math.max(0, balance - actualPrincipalPaid);
    if (balance < 0.01) {
      balance = 0;
    }

    cumulativePrincipal = Math.min(principal, cumulativePrincipal + actualPrincipalPaid);
    cumulativeInterest += interestPaid;

    rows.push({
      month,
      year: Math.ceil(month / 12),
      payment,
      principalPaid: actualPrincipalPaid,
      interestPaid,
      extraPaid,
      remainingBalance: balance,
      cumulativePrincipal,
      cumulativeInterest,
      cumulativePrincipalPercent:
        principal > 0 ? roundTo((cumulativePrincipal / principal) * 100, 1) : 100,
    });
  }

  return rows;
}

function summarizeYearly(
  monthlySchedule: readonly AmortizationMonthRow[]
): AmortizationYearRow[] {
  const byYear = new Map<number, AmortizationYearRow>();

  for (const row of monthlySchedule) {
    const existing = byYear.get(row.year);
    if (existing) {
      existing.principalPaid += row.principalPaid;
      existing.interestPaid += row.interestPaid;
      existing.totalPaid += row.payment;
      existing.endingBalance = row.remainingBalance;
      existing.cumulativePrincipalPercent = row.cumulativePrincipalPercent;
    } else {
      byYear.set(row.year, {
        year: row.year,
        principalPaid: row.principalPaid,
        interestPaid: row.interestPaid,
        totalPaid: row.payment,
        endingBalance: row.remainingBalance,
        cumulativePrincipalPercent: row.cumulativePrincipalPercent,
      });
    }
  }

  return Array.from(byYear.values());
}

function computeRepaymentMilestones(
  monthlySchedule: readonly AmortizationMonthRow[]
): RepaymentPercentileMilestone[] {
  const thresholds: readonly (25 | 50 | 75 | 90 | 100)[] = [25, 50, 75, 90, 100];
  const totalMonths = monthlySchedule.length;
  if (totalMonths === 0) return [];

  const milestones: RepaymentPercentileMilestone[] = [];
  for (const percentile of thresholds) {
    const match =
      monthlySchedule.find(
        (row) => row.cumulativePrincipalPercent >= percentile - 0.05
      ) ?? monthlySchedule[totalMonths - 1];

    milestones.push({
      percentile,
      month: match.month,
      year: Math.ceil(match.month / 12),
      monthInYear: ((match.month - 1) % 12) + 1,
      tenureElapsedPercent: roundTo((match.month / totalMonths) * 100, 1),
      remainingBalance: match.remainingBalance,
    });
  }

  return milestones;
}

export function calculateEmi(input: EmiInput): EmiSummary {
  const principal = Math.max(0, Number.isFinite(input.principal) ? input.principal : 0);
  const annualRate = Math.max(0, Number.isFinite(input.annualRate) ? input.annualRate : 0);
  const rawTenure = Math.max(1, Number.isFinite(input.tenureValue) ? input.tenureValue : 1);
  const scheduledMonths = Math.max(
    1,
    Math.round(input.tenureUnit === "years" ? rawTenure * 12 : rawTenure)
  );
  const extraMonthlyPayment = Math.max(
    0,
    Number.isFinite(input.extraMonthlyPayment ?? 0)
      ? (input.extraMonthlyPayment ?? 0)
      : 0
  );

  const monthlyEmi = computeBaseMonthlyEmi(principal, annualRate, scheduledMonths);
  const monthlySchedule = buildSchedule(
    principal,
    annualRate,
    scheduledMonths,
    monthlyEmi,
    extraMonthlyPayment
  );

  const totalInterest = monthlySchedule.reduce(
    (sum, row) => sum + row.interestPaid,
    0
  );
  const totalPayment = principal + totalInterest;

  // Baseline comparison when extra monthly payment is provided
  let interestSaved = 0;
  let interestSavedPercent = 0;
  let monthsSaved = 0;

  if (extraMonthlyPayment > 0 && principal > 0) {
    const baselineSchedule = buildSchedule(
      principal,
      annualRate,
      scheduledMonths,
      monthlyEmi,
      0
    );
    const baselineInterest = baselineSchedule.reduce(
      (sum, row) => sum + row.interestPaid,
      0
    );
    interestSaved = Math.max(0, baselineInterest - totalInterest);
    interestSavedPercent =
      baselineInterest > 0 ? roundTo((interestSaved / baselineInterest) * 100, 1) : 0;
    monthsSaved = Math.max(0, baselineSchedule.length - monthlySchedule.length);
  }

  const principalPercent =
    totalPayment > 0 ? roundTo((principal / totalPayment) * 100, 1) : 0;
  const interestPercent =
    totalPayment > 0 ? roundTo(Math.max(0, 100 - principalPercent), 1) : 0;
  const interestToPrincipalPercent =
    principal > 0 ? roundTo((totalInterest / principal) * 100, 1) : 0;

  const effectiveMonthlyPayment = monthlyEmi + extraMonthlyPayment;

  return {
    monthlyEmi,
    effectiveMonthlyPayment,
    principal,
    totalInterest,
    totalPayment,
    principalPercent,
    interestPercent,
    interestToPrincipalPercent,
    monthlyRatePercent: roundTo(annualRate / 12, 3),
    scheduledMonths,
    actualMonths: monthlySchedule.length,
    monthsSaved,
    interestSaved,
    interestSavedPercent,
    milestones: computeRepaymentMilestones(monthlySchedule),
    ratePercentile: calculateRatePercentile(annualRate, input.presetId ?? "home"),
    dti: calculateDtiAnalysis(effectiveMonthlyPayment, input.monthlyIncome),
    monthlySchedule,
    yearlySchedule: summarizeYearly(monthlySchedule),
  };
}

export function buildAmortizationCsv(
  rows: readonly AmortizationYearRow[],
  currencyCode: string
): string {
  const header = [
    "Year",
    `Principal Paid (${currencyCode})`,
    `Interest Paid (${currencyCode})`,
    `Total Paid (${currencyCode})`,
    `Ending Balance (${currencyCode})`,
    "Principal Paid (%)",
  ].join(",");

  const body = rows.map((row) =>
    [
      row.year,
      roundTo(row.principalPaid, 2),
      roundTo(row.interestPaid, 2),
      roundTo(row.totalPaid, 2),
      roundTo(row.endingBalance, 2),
      row.cumulativePrincipalPercent,
    ].join(",")
  );

  return [header, ...body].join("\n");
}
