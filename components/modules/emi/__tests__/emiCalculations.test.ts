import { describe, expect, it } from "vitest";
import {
  buildAmortizationCsv,
  calculateDtiAnalysis,
  calculateEmi,
  calculateRatePercentile,
  computeBaseMonthlyEmi,
  roundTo,
} from "../emiCalculations";

describe("EMI calculation engine (emiCalculations)", () => {
  it("computes standard monthly EMI accurately for positive interest rates", () => {
    // Standard benchmark: 100,000 at 12% p.a. for 12 months => 8,884.88
    const emi = computeBaseMonthlyEmi(100_000, 12, 12);
    expect(roundTo(emi, 2)).toBe(8884.88);
  });

  it("handles 0% interest rate without division by zero", () => {
    const summary = calculateEmi({
      principal: 120_000,
      annualRate: 0,
      tenureValue: 12,
      tenureUnit: "months",
    });

    expect(summary.monthlyEmi).toBe(10_000);
    expect(summary.totalInterest).toBe(0);
    expect(summary.totalPayment).toBe(120_000);
    expect(summary.principalPercent).toBe(100);
    expect(summary.interestPercent).toBe(0);
    expect(summary.monthlySchedule).toHaveLength(12);
    expect(summary.monthlySchedule[11].remainingBalance).toBe(0);
  });

  it("produces consistent schedules where ending balance reaches zero and percentages sum to 100", () => {
    const summary = calculateEmi({
      principal: 1_000_000,
      annualRate: 9,
      tenureValue: 10,
      tenureUnit: "years",
      presetId: "home",
    });

    expect(summary.scheduledMonths).toBe(120);
    expect(summary.yearlySchedule).toHaveLength(10);
    expect(summary.yearlySchedule[9].endingBalance).toBe(0);
    expect(summary.yearlySchedule[9].cumulativePrincipalPercent).toBe(100);
    expect(roundTo(summary.principalPercent + summary.interestPercent, 1)).toBe(
      100
    );
    expect(summary.interestToPrincipalPercent).toBeGreaterThan(50);
  });

  it("computes repayment principal percentile milestones (P25, P50, P75, P90, P100)", () => {
    const summary = calculateEmi({
      principal: 500_000,
      annualRate: 10,
      tenureValue: 20,
      tenureUnit: "years",
    });

    expect(summary.milestones.map((m) => m.percentile)).toEqual([
      25, 50, 75, 90, 100,
    ]);

    // Because early payments are interest-heavy, P50 of principal happens past month 120
    const p50 = summary.milestones.find((m) => m.percentile === 50)!;
    const p100 = summary.milestones.find((m) => m.percentile === 100)!;
    expect(p50.month).toBeGreaterThan(120);
    expect(p100.month).toBe(240);
    expect(p100.remainingBalance).toBe(0);
  });

  it("simulates extra monthly prepayment savings and tenure reduction", () => {
    const summary = calculateEmi({
      principal: 1_000_000,
      annualRate: 8.5,
      tenureValue: 20,
      tenureUnit: "years",
      extraMonthlyPayment: 5_000,
    });

    expect(summary.interestSaved).toBeGreaterThan(0);
    expect(summary.interestSavedPercent).toBeGreaterThan(0);
    expect(summary.monthsSaved).toBeGreaterThan(0);
    expect(summary.actualMonths).toBeLessThan(summary.scheduledMonths);
    expect(summary.monthlySchedule[summary.actualMonths - 1].remainingBalance).toBe(0);
  });

  it("classifies interest rate percentiles relative to loan preset benchmarks", () => {
    const lowRate = calculateRatePercentile(5.0, "home");
    const medianRate = calculateRatePercentile(7.5, "home");
    const highRate = calculateRatePercentile(15.0, "home");

    expect(lowRate.percentile).toBeLessThanOrEqual(25);
    expect(lowRate.label).toBe("Top-tier rate");
    expect(medianRate.percentile).toBe(50);
    expect(highRate.percentile).toBeGreaterThanOrEqual(90);
    expect(highRate.label).toBe("Above average");
  });

  it("computes DTI affordability percentages and classifications", () => {
    expect(calculateDtiAnalysis(20_000, 0)).toBeNull();
    expect(calculateDtiAnalysis(25_000, 100_000)).toMatchObject({
      dtiPercent: 25,
      status: "Comfortable",
      remainingIncome: 75_000,
    });
    expect(calculateDtiAnalysis(40_000, 100_000)).toMatchObject({
      dtiPercent: 40,
      status: "Moderate",
    });
    expect(calculateDtiAnalysis(60_000, 100_000)).toMatchObject({
      dtiPercent: 60,
      status: "Stretched",
    });
  });

  it("exports valid CSV rows for the amortization schedule", () => {
    const summary = calculateEmi({
      principal: 120_000,
      annualRate: 10,
      tenureValue: 2,
      tenureUnit: "years",
    });

    const csv = buildAmortizationCsv(summary.yearlySchedule, "USD");
    const lines = csv.split("\n");
    expect(lines).toHaveLength(3); // header + 2 years
    expect(lines[0]).toContain("Principal Paid (USD)");
    expect(lines[2]).toContain(",100");
  });
});
