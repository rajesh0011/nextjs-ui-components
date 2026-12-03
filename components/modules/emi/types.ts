export type LoanPresetId = "home" | "car" | "personal" | "education";
export type TenureUnit = "years" | "months";

export interface LoanPreset {
  id: LoanPresetId;
  label: string;
  description: string;
  defaultPrincipalUsd: number;
  defaultAnnualRate: number;
  defaultTenureYears: number;
  maxTenureYears: number;
  benchmarkRange: {
    low: number; // ~10th percentile market rate
    median: number; // ~50th percentile market rate
    high: number; // ~90th percentile market rate
  };
}

export interface EmiInput {
  principal: number;
  annualRate: number; // percentage e.g. 8.5
  tenureValue: number;
  tenureUnit: TenureUnit;
  extraMonthlyPayment?: number;
  monthlyIncome?: number;
  presetId?: LoanPresetId;
}

export interface AmortizationMonthRow {
  month: number;
  year: number;
  payment: number;
  principalPaid: number;
  interestPaid: number;
  extraPaid: number;
  remainingBalance: number;
  cumulativePrincipal: number;
  cumulativeInterest: number;
  cumulativePrincipalPercent: number;
}

export interface AmortizationYearRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  endingBalance: number;
  cumulativePrincipalPercent: number;
}

export interface RepaymentPercentileMilestone {
  percentile: 25 | 50 | 75 | 90 | 100;
  month: number;
  year: number;
  monthInYear: number;
  tenureElapsedPercent: number;
  remainingBalance: number;
}

export interface RatePercentileInfo {
  percentile: number; // 1-99 (lower = better/cheaper rate)
  betterThanPercent: number;
  label: "Top-tier rate" | "Competitive rate" | "Market average" | "Above average";
  tone: "emerald" | "sky" | "amber" | "rose";
}

export interface DtiAnalysis {
  dtiPercent: number;
  status: "Comfortable" | "Moderate" | "Stretched";
  tone: "emerald" | "amber" | "rose";
  remainingIncome: number;
}

export interface EmiSummary {
  monthlyEmi: number;
  effectiveMonthlyPayment: number;
  principal: number;
  totalInterest: number;
  totalPayment: number;
  principalPercent: number;
  interestPercent: number;
  interestToPrincipalPercent: number;
  monthlyRatePercent: number;
  scheduledMonths: number;
  actualMonths: number;
  monthsSaved: number;
  interestSaved: number;
  interestSavedPercent: number;
  milestones: RepaymentPercentileMilestone[];
  ratePercentile: RatePercentileInfo;
  dti: DtiAnalysis | null;
  monthlySchedule: AmortizationMonthRow[];
  yearlySchedule: AmortizationYearRow[];
}
