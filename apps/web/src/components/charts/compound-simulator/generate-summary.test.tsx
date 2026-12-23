import { render } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { generateSummary, type SummaryInput } from "./generate-summary";

const baseInput: SummaryInput = {
  initialAmount: 3_500_000,
  monthlyContribution: 50_000,
  annualReturnRate: 5,
  contributionYears: 20,
  withdrawalStartYear: 20,
  withdrawalYears: 0,
  finalTotal: 18_500_000,
  finalPrincipal: 15_500_000,
  finalInterest: 3_000_000,
};

function renderText(input: SummaryInput) {
  const { container } = render(<div>{generateSummary(input)}</div>);
  return container.textContent ?? "";
}

describe("generateSummary", () => {
  test("generates full summary with all fields", () => {
    const text = renderText(baseInput);
    expect(text).toContain("Starting with a current investment of ¥3.5M,");
    expect(text).toContain("contribute ¥50K per month at a 5% annual return,");
    expect(text).toContain("by year 20, you are projected to have about ¥18.5M after tax.");
    expect(text).toContain("about ¥3M is after-tax gains");
    expect(text).toContain("about 19% on principal");
  });

  test("renders total amount in bold", () => {
    const { container } = render(<div>{generateSummary(baseInput)}</div>);
    const strong = container.querySelector("strong");
    expect(strong).not.toBeNull();
    expect(strong?.textContent).toContain("¥18.5M");
  });

  test("omits initial amount when zero", () => {
    const text = renderText({ ...baseInput, initialAmount: 0 });
    expect(text).not.toContain("Starting with");
    expect(text).toContain("¥50K per month");
  });

  test("omits monthly contribution when zero", () => {
    const text = renderText({ ...baseInput, monthlyContribution: 0 });
    expect(text).not.toContain("per month");
    expect(text).toContain("invest at a 5% annual return");
  });

  test("handles large amounts with oku format", () => {
    const text = renderText({
      ...baseInput,
      finalTotal: 150_000_000,
      finalInterest: 100_000_000,
    });
    expect(text).toContain("about ¥150M after tax");
  });

  test("omits interest breakdown narrative when interest is zero", () => {
    const text = renderText({
      ...baseInput,
      finalInterest: 0,
    });
    // Narrative should not mention interest breakdown, but results table still shows it
    expect(text).not.toContain("gains, a return of");
  });

  describe("withdrawal summary", () => {
    test("generates withdrawal summary with low depletion risk", () => {
      const text = renderText({
        ...baseInput,
        withdrawalYears: 25,
        monthlyWithdrawal: 150_000,
        drawdownFinalTotal: 5_000_000,
        depletionProbability: 0.02,
      });
      expect(text).toContain("withdraw ¥150K per month (take-home) for 25 years,");
      expect(text).toContain("about ¥5M (after tax) remaining");
      expect(text).toContain("The risk of depletion is low, at about 2.0%");
    });

    test("generates withdrawal summary with moderate depletion risk", () => {
      const text = renderText({
        ...baseInput,
        withdrawalYears: 25,
        monthlyWithdrawal: 150_000,
        drawdownFinalTotal: 5_000_000,
        depletionProbability: 0.123,
      });
      expect(text).toContain("about ¥5M (after tax) remaining");
      expect(text).toContain("about 12.3% chance of running out of funds");
    });

    test("generates withdrawal summary with high depletion risk and withdrawal rate", () => {
      const text = renderText({
        ...baseInput,
        withdrawalYears: 25,
        monthlyWithdrawal: 150_000,
        drawdownFinalTotal: 3_000_000,
        depletionProbability: 0.39,
      });
      expect(text).toContain("the median outcome leaves about ¥3M (after tax) remaining, but");
      expect(text).toContain("about 39.0% chance of running out of funds");
      expect(text).toContain("The annual withdrawal rate is");
      expect(text).toContain("after-tax effective return");
    });

    test("shows depletion message with withdrawal rate explanation", () => {
      const text = renderText({
        ...baseInput,
        withdrawalYears: 30,
        monthlyWithdrawal: 300_000,
        drawdownFinalTotal: 0,
        depletionProbability: 0.85,
      });
      expect(text).toContain("about a 85.0% chance of running out of funds");
      expect(text).toContain("The annual withdrawal rate is");
      expect(text).toContain("after-tax effective return");
      expect(text).toContain("principal will shrink");
    });

    test("generates withdrawal summary with zero depletion risk", () => {
      const text = renderText({
        ...baseInput,
        withdrawalYears: 10,
        monthlyWithdrawal: 50_000,
        drawdownFinalTotal: 10_000_000,
        depletionProbability: 0,
      });
      expect(text).toContain("about ¥10M (after tax) remaining");
      // Narrative should not mention depletion risk, but results table shows 0.0% depletion
      expect(text).not.toContain("running out of funds");
    });

    test("does not show withdrawal summary when withdrawalYears is 0", () => {
      const text = renderText({
        ...baseInput,
        withdrawalYears: 0,
        monthlyWithdrawal: 150_000,
        drawdownFinalTotal: 5_000_000,
        depletionProbability: 0.1,
      });
      expect(text).not.toContain("withdraw");
      expect(text).not.toContain("depletion");
    });
  });

  describe("expense ratio", () => {
    test("includes expense ratio in return description", () => {
      const text = renderText({ ...baseInput, expenseRatio: 0.5 });
      expect(text).toContain("after a 0.5% expense ratio");
    });

    test("does not mention expense ratio when zero", () => {
      const text = renderText({ ...baseInput, expenseRatio: 0 });
      expect(text).not.toContain("expense ratio");
    });
  });

  describe("rate-based withdrawal summary", () => {
    test("generates rate mode summary text with effective rate", () => {
      const text = renderText({
        ...baseInput,
        withdrawalYears: 25,
        withdrawalMode: "rate",
        withdrawalRate: 4,
        monthlyWithdrawal: 50_000,
        drawdownFinalTotal: 5_000_000,
        depletionProbability: 0.02,
      });
      expect(text).toContain("withdraw 4% of your starting assets per year for 25 years,");
      expect(text).toContain("In year 1 you withdraw about ¥600K per year (take-home)");
      expect(text).toContain("effective withdrawal rate of about");
      expect(text).toContain("Withdrawals then increase with inflation");
    });

    test("uses the grossed-up tax rate in the effective withdrawal rate", () => {
      const text = renderText({
        ...baseInput,
        withdrawalYears: 25,
        withdrawalMode: "rate",
        withdrawalRate: 4,
        monthlyWithdrawal: 50_000,
        finalTotal: 796_850,
        finalPrincipal: 0,
        finalInterest: 796_850,
      });

      expect(text).toContain("effective withdrawal rate of about 5.0%");
    });

    test("generates rate mode summary text without effective rate when taxFree", () => {
      const text = renderText({
        ...baseInput,
        withdrawalYears: 25,
        withdrawalMode: "rate",
        withdrawalRate: 4,
        monthlyWithdrawal: 50_000,
        drawdownFinalTotal: 5_000_000,
        depletionProbability: 0.02,
        taxFree: true,
      });
      expect(text).toContain("In year 1 you withdraw about ¥600K per year.");
      expect(text).toContain("Withdrawals then increase with inflation");
      expect(text).not.toContain("effective withdrawal rate");
    });

    test("generates rate mode summary with overlap", () => {
      const text = renderText({
        ...baseInput,
        contributionYears: 20,
        withdrawalStartYear: 10,
        withdrawalYears: 20,
        withdrawalMode: "rate",
        withdrawalRate: 4,
        monthlyWithdrawal: 50_000,
        drawdownFinalTotal: 5_000_000,
        depletionProbability: 0.05,
      });
      expect(text).toContain("keep contributing");
      expect(text).toContain("from year");
      expect(text).toContain("4% per year");
    });

    test("generates rate mode with gap period", () => {
      const text = renderText({
        ...baseInput,
        contributionYears: 10,
        withdrawalStartYear: 15,
        withdrawalYears: 20,
        withdrawalMode: "rate",
        withdrawalRate: 4,
        drawdownFinalTotal: 5_000_000,
        depletionProbability: 0.05,
      });
      expect(text).toContain("for 10 years and then stay invested for 5 more years,");
      expect(text).toContain("4% of your starting assets per year");
    });
  });

  test("handles summaryYear=0 and initialAmount=0", () => {
    const text = renderText({
      ...baseInput,
      initialAmount: 0,
      monthlyContribution: 0,
      contributionYears: 0,
      withdrawalStartYear: 0,
      withdrawalYears: 10,
      finalTotal: 0,
      finalPrincipal: 0,
      finalInterest: 0,
      monthlyWithdrawal: 100_000,
      drawdownFinalTotal: 0,
      depletionProbability: 1.0,
    });
    expect(text).toContain("initial assets");
    expect(text).toContain("start investing");
  });

  describe("summary year (BUG-1 fix)", () => {
    test("shows summaryYear instead of contributionYears when idle period exists", () => {
      const text = renderText({
        ...baseInput,
        contributionYears: 20,
        withdrawalStartYear: 30,
        withdrawalYears: 25,
        finalTotal: 30_000_000,
        monthlyWithdrawal: 100_000,
        drawdownFinalTotal: 5_000_000,
        depletionProbability: 0.05,
      });
      // Should say "year 30" (summaryYear), not "year 20" (contributionYears)
      expect(text).toContain("by year 30,");
      expect(text).not.toContain("by year 20,");
    });

    test("shows contributionYears when no withdrawal", () => {
      const text = renderText({
        ...baseInput,
        contributionYears: 20,
        withdrawalStartYear: 20,
        withdrawalYears: 0,
      });
      expect(text).toContain("by year 20,");
    });
  });

  describe("currentAge", () => {
    test("shows age-based label when currentAge is provided", () => {
      const text = renderText({
        ...baseInput,
        currentAge: 30,
      });
      expect(text).toContain("by age 50 (year 20),");
    });

    test("does not show age label when currentAge is undefined", () => {
      const text = renderText(baseInput);
      expect(text).toContain("by year 20,");
      expect(text).not.toContain("by age");
    });
  });

  describe("new timeline patterns", () => {
    test("generates gap (idle) period summary", () => {
      const text = renderText({
        ...baseInput,
        contributionYears: 10,
        withdrawalStartYear: 15,
        withdrawalYears: 20,
        monthlyWithdrawal: 100_000,
        drawdownFinalTotal: 5_000_000,
        depletionProbability: 0.05,
      });
      expect(text).toContain("for 10 years and then stay invested for 5 more years,");
      expect(text).toContain("withdraw ¥100K per month (take-home) for 20 years,");
    });

    test("generates overlap period summary", () => {
      const text = renderText({
        ...baseInput,
        contributionYears: 20,
        withdrawalStartYear: 10,
        withdrawalYears: 20,
        monthlyWithdrawal: 100_000,
        drawdownFinalTotal: 5_000_000,
        depletionProbability: 0.05,
      });
      expect(text).toContain("keep contributing");
      expect(text).toContain("from year 10");
    });

    test("generates immediate withdrawal summary", () => {
      const text = renderText({
        ...baseInput,
        initialAmount: 10_000_000,
        monthlyContribution: 0,
        contributionYears: 0,
        withdrawalStartYear: 0,
        withdrawalYears: 30,
        finalTotal: 10_000_000,
        finalPrincipal: 10_000_000,
        finalInterest: 0,
        monthlyWithdrawal: 100_000,
        drawdownFinalTotal: 2_000_000,
        depletionProbability: 0.1,
      });
      expect(text).toContain("Starting with a current investment of ¥10M,");
      expect(text).toContain("withdraw ¥100K per month (take-home) for 30 years,");
      expect(text).not.toContain("start investing with initial assets");
    });
  });
});
