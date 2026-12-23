import { Fragment, type ReactNode } from "react";
import { formatCompactCurrency } from "../../../lib/format";
import { computeSummaryYear } from "./compound-simulator-utils";
import { TAX_RATE } from "./constants";

export interface SummaryInput {
  initialAmount: number;
  monthlyContribution: number;
  annualReturnRate: number;
  contributionYears: number;
  withdrawalStartYear: number;
  withdrawalYears: number;
  finalTotal: number;
  finalPrincipal: number;
  finalInterest: number;
  monthlyWithdrawal?: number;
  grossMonthlyExpense?: number;
  monthlyPensionIncome?: number;
  monthlyOtherIncome?: number;
  drawdownFinalTotal?: number;
  depletionProbability?: number;
  pensionStartYear?: number;
  taxFree?: boolean;
  withdrawalMode?: "rate" | "amount";
  withdrawalRate?: number;
  expenseRatio?: number;
  withdrawalMilestones?: { year: number; annual: number }[];
  currentAge?: number;
}

function yen(amount: number): string {
  return formatCompactCurrency(Math.abs(amount));
}

export function generateSummary(input: SummaryInput): ReactNode {
  const {
    initialAmount,
    monthlyContribution,
    annualReturnRate,
    contributionYears,
    withdrawalStartYear,
    withdrawalYears,
    finalTotal,
    finalPrincipal,
    finalInterest,
    monthlyWithdrawal,
    grossMonthlyExpense,
    monthlyPensionIncome = 0,
    monthlyOtherIncome = 0,
    drawdownFinalTotal,
    depletionProbability,
    pensionStartYear,
    taxFree,
    withdrawalMode = "amount",
    withdrawalRate = 0,
    expenseRatio = 0,
    withdrawalMilestones,
    currentAge,
  } = input;

  const parts: ReactNode[] = [];

  // 1. Start amount
  if (initialAmount > 0) {
    parts.push(`Starting with a current investment of ${yen(initialAmount)},`);
  }

  // 2. Monthly contribution
  const lead = initialAmount > 0 ? "if you" : "If you";
  const returnDesc =
    expenseRatio > 0
      ? `a ${annualReturnRate}% annual return (after a ${expenseRatio}% expense ratio)`
      : `a ${annualReturnRate}% annual return`;
  const idleYears = withdrawalYears > 0 ? Math.max(0, withdrawalStartYear - contributionYears) : 0;
  if (monthlyContribution > 0 && contributionYears > 0) {
    if (idleYears > 0) {
      parts.push(
        `${lead} contribute ${yen(monthlyContribution)} per month at ${returnDesc} for ${contributionYears} years and then stay invested for ${idleYears} more years,`,
      );
    } else {
      parts.push(`${lead} contribute ${yen(monthlyContribution)} per month at ${returnDesc},`);
    }
  } else {
    parts.push(`${lead} invest at ${returnDesc},`);
  }

  // 3. Result with bold total
  const summaryYear = computeSummaryYear(contributionYears, withdrawalStartYear, withdrawalYears);
  const yearLabel =
    currentAge != null
      ? `by age ${currentAge + summaryYear} (year ${summaryYear}), `
      : `by year ${summaryYear}, `;

  if (summaryYear > 0) {
    parts.push(
      <span key="result">
        {yearLabel}
        you are projected to have about{" "}
        <strong className="font-semibold text-foreground">{yen(finalTotal)}</strong>
        {taxFree ? "" : " after tax"}.
      </span>,
    );
  } else if (initialAmount > 0) {
    // initialAmount is already mentioned in Part 1, skip redundant mention
  } else {
    parts.push(
      <span key="result">
        you start investing with initial assets of about{" "}
        <strong className="font-semibold text-foreground">{yen(finalTotal)}</strong>.
      </span>,
    );
  }

  // 4. Interest breakdown
  if (finalInterest > 0 && finalPrincipal > 0) {
    const gainPct = Math.round((finalInterest / finalPrincipal) * 100);
    parts.push(
      `Of that, about ${yen(finalInterest)} is ${taxFree ? "" : "after-tax "}gains, a return of about ${gainPct}% on principal.`,
    );
  }

  // 5. Drawdown summary
  const hasWithdrawal =
    withdrawalMode === "rate"
      ? withdrawalRate > 0 && withdrawalYears > 0
      : monthlyWithdrawal != null && monthlyWithdrawal > 0 && withdrawalYears > 0;

  if (hasWithdrawal) {
    const overlap =
      contributionYears > 0 ? Math.max(0, contributionYears - withdrawalStartYear) : 0;

    const overlapIntro =
      withdrawalStartYear === 0
        ? "If you keep contributing and withdraw "
        : `If you keep contributing and, from year ${withdrawalStartYear}, withdraw `;

    let preamble: string;
    if (withdrawalMode === "rate") {
      const intro =
        contributionYears === 0 && withdrawalStartYear === 0
          ? "If you withdraw "
          : overlap > 0
            ? overlapIntro
            : "Afterward, if you withdraw ";
      preamble =
        overlap > 0
          ? `${intro}${withdrawalRate}% per year for ${withdrawalYears} years,`
          : `${intro}${withdrawalRate}% of your starting assets per year for ${withdrawalYears} years,`;
    } else {
      const totalIncome = monthlyPensionIncome + monthlyOtherIncome;
      const gross = grossMonthlyExpense ?? monthlyWithdrawal!;
      const takeHome = taxFree ? "" : " (take-home)";
      let monthlyDesc: string;
      if (totalIncome > 0 && gross > totalIncome) {
        const incomeParts: string[] = [];
        if (monthlyPensionIncome > 0) incomeParts.push(`pension of ${yen(monthlyPensionIncome)}`);
        if (monthlyOtherIncome > 0) incomeParts.push(`other income of ${yen(monthlyOtherIncome)}`);
        const netWithdrawal = Math.max(gross - totalIncome, 0);
        monthlyDesc = `${yen(netWithdrawal)} per month${takeHome} (your ${yen(gross)} monthly living expenses minus ${incomeParts.join(" and ")})`;
      } else {
        monthlyDesc = `${yen(monthlyWithdrawal!)} per month${takeHome}`;
      }
      if (contributionYears === 0 && withdrawalStartYear === 0) {
        preamble = `If you withdraw ${monthlyDesc} for ${withdrawalYears} years,`;
      } else if (overlap > 0) {
        preamble = `${overlapIntro}${monthlyDesc} for ${withdrawalYears} years,`;
      } else {
        preamble = `Afterward, if you withdraw ${monthlyDesc} for ${withdrawalYears} years,`;
      }
    }

    const depPct = depletionProbability != null ? depletionProbability : 0;

    let rateSuffix: string;
    if (withdrawalMode === "rate") {
      const rateMonthly = monthlyWithdrawal ?? 0;
      const rateAnnual = rateMonthly * 12;

      const withdrawalText =
        rateMonthly > 0 ? `about ${yen(rateAnnual)} per year${!taxFree ? " (take-home)" : ""}` : "";

      let milestonesText = "";
      if (withdrawalMilestones && withdrawalMilestones.length > 0) {
        const parts = withdrawalMilestones.map((m) => `year ${m.year}: about ${yen(m.annual)}/yr`);
        milestonesText = ` (${parts.join(", ")})`;
      }

      if (withdrawalText && !taxFree && finalTotal > 0) {
        const grossInterest = finalInterest > 0 ? finalInterest / (1 - TAX_RATE) : 0;
        const grossPortfolio = finalPrincipal + grossInterest;
        const gainRatio =
          grossPortfolio > finalPrincipal && grossPortfolio > 0
            ? (grossPortfolio - finalPrincipal) / grossPortfolio
            : 0;
        const effectiveRate = withdrawalRate / (1 - gainRatio * TAX_RATE);
        const taxImpact =
          effectiveRate > withdrawalRate * 1.01
            ? ` (a ${withdrawalRate}% take-home rate plus tax on the gains portion)`
            : "";
        rateSuffix = `In year 1 you withdraw ${withdrawalText}${taxImpact}, for an effective withdrawal rate of about ${effectiveRate.toFixed(1)}%. Withdrawals then increase with inflation${milestonesText}.`;
      } else if (withdrawalText) {
        rateSuffix = `In year 1 you withdraw ${withdrawalText}. Withdrawals then increase with inflation${milestonesText}.`;
      } else {
        rateSuffix = "";
      }
    } else {
      const annualWithdrawal = monthlyWithdrawal! * 12;
      const computedWithdrawalRate = finalTotal > 0 ? (annualWithdrawal / finalTotal) * 100 : 0;
      const grossInterest =
        !taxFree && finalInterest > 0 ? finalInterest / (1 - TAX_RATE) : finalInterest;
      const grossPortfolio = finalPrincipal + Math.max(0, grossInterest);
      const gainRatio =
        !taxFree && grossPortfolio > finalPrincipal && grossPortfolio > 0
          ? (grossPortfolio - finalPrincipal) / grossPortfolio
          : 0;
      const effectiveReturn = taxFree
        ? annualReturnRate
        : annualReturnRate * (1 - gainRatio * TAX_RATE);
      const effectiveReturnStr = effectiveReturn.toFixed(1);
      const returnLabel = taxFree
        ? `the expected return of ${annualReturnRate}%`
        : `the after-tax effective return of ${effectiveReturnStr}% (${annualReturnRate}% before tax)`;
      const diff = computedWithdrawalRate - effectiveReturn;
      const rateComparison =
        diff > 1
          ? `exceeds ${returnLabel}, so principal will shrink`
          : diff >= -1
            ? `is about the same as ${returnLabel}, so principal may erode depending on market swings`
            : `is below ${returnLabel}, making it easier to preserve assets`;
      rateSuffix = `The annual withdrawal rate is ${computedWithdrawalRate.toFixed(1)}% (${yen(annualWithdrawal)} per year ÷ ${yen(finalTotal)} in assets), which ${rateComparison}.`;
    }

    const boldRemaining = (
      <strong key="drawdown-remaining" className="font-semibold text-foreground">
        {yen(drawdownFinalTotal ?? 0)}
      </strong>
    );

    const remainLabel = taxFree ? "" : " (after tax)";
    const suffixText = rateSuffix ? ` ${rateSuffix}` : "";

    if (drawdownFinalTotal != null && drawdownFinalTotal > 0) {
      if (depPct > 0.2) {
        parts.push(
          <span key="drawdown">
            {preamble} the median outcome leaves about {boldRemaining}
            {remainLabel} remaining, but there is about {(depPct * 100).toFixed(1)}% chance of
            running out of funds.{suffixText}
          </span>,
        );
      } else if (depPct > 0.05) {
        parts.push(
          <span key="drawdown">
            {preamble} the median outcome leaves about {boldRemaining}
            {remainLabel} remaining. However, there is about {(depPct * 100).toFixed(1)}% chance of
            running out of funds.{suffixText}
          </span>,
        );
      } else if (depPct > 0) {
        parts.push(
          <span key="drawdown">
            {preamble} the median outcome leaves about {boldRemaining}
            {remainLabel} remaining. The risk of depletion is low, at about{" "}
            {(depPct * 100).toFixed(1)}%.{suffixText}
          </span>,
        );
      } else {
        parts.push(
          <span key="drawdown">
            {preamble} the median outcome leaves about {boldRemaining}
            {remainLabel} remaining.{suffixText}
          </span>,
        );
      }
    } else {
      parts.push(
        `${preamble} there is about a ${(depPct * 100).toFixed(1)}% chance of running out of funds.${suffixText}`,
      );
    }
  }

  // Calculation breakdown
  const effectiveRate = annualReturnRate - expenseRatio;
  const monthlyRate = Math.pow(1 + effectiveRate / 100, 1 / 12) - 1;
  const taxRateUsed = taxFree ? 0 : TAX_RATE;

  const formulaRows: ReactNode[] = [];

  // Accumulation formulas
  formulaRows.push(
    <li key="rate">
      Effective annual return: {annualReturnRate}% - {expenseRatio}% = {effectiveRate.toFixed(2)}%
      {" → "}monthly rate: (1 + {effectiveRate.toFixed(2)}%)^(1/12) - 1 ={" "}
      {(monthlyRate * 100).toFixed(4)}%
    </li>,
  );

  if (finalPrincipal > 0) {
    const contribTotal = monthlyContribution * 12 * contributionYears;
    formulaRows.push(
      <li key="principal">
        Principal: {yen(initialAmount)}
        {contribTotal > 0 && (
          <>
            {" "}
            + {yen(monthlyContribution)} × 12 × {contributionYears} yr = {yen(finalPrincipal)}
          </>
        )}
      </li>,
    );
  }

  if (summaryYear > 0) {
    const totalMonths = summaryYear * 12;
    const contribMonths = contributionYears * 12;
    const r = (monthlyRate * 100).toFixed(4);

    // FV of initial amount
    if (initialAmount > 0) {
      const fvInitial = initialAmount * Math.pow(1 + monthlyRate, totalMonths);
      formulaRows.push(
        <li key="fv-initial">
          Initial investment growth: {yen(initialAmount)} × (1 + {r}%)^{totalMonths} months ={" "}
          {yen(Math.round(fvInitial))}
        </li>,
      );
    }

    // FV of monthly contributions
    if (monthlyContribution > 0 && contributionYears > 0) {
      const fvAnnuity =
        monthlyRate > 0
          ? monthlyContribution * ((Math.pow(1 + monthlyRate, contribMonths) - 1) / monthlyRate)
          : monthlyContribution * contribMonths;
      const idleMonths = totalMonths - contribMonths;
      const fvContrib =
        idleMonths > 0 ? fvAnnuity * Math.pow(1 + monthlyRate, idleMonths) : fvAnnuity;
      if (idleMonths > 0) {
        formulaRows.push(
          <li key="fv-contrib">
            Contribution growth: {yen(monthlyContribution)} × ((1 + {r}%)^{contribMonths} - 1) / {r}
            % × (1 + {r}%)^{idleMonths} = {yen(Math.round(fvContrib))}
          </li>,
        );
      } else {
        formulaRows.push(
          <li key="fv-contrib">
            Contribution growth: {yen(monthlyContribution)} × ((1 + {r}%)^{contribMonths} - 1) / {r}
            % = {yen(Math.round(fvContrib))}
          </li>,
        );
      }
    }

    const grossInterest =
      taxRateUsed > 0 && finalInterest > 0
        ? Math.round(finalInterest / (1 - taxRateUsed))
        : finalInterest;
    const grossTotal = finalPrincipal + grossInterest;
    formulaRows.push(
      <li key="compound">
        Pre-tax assets after {summaryYear} years: about {yen(grossTotal)}
      </li>,
    );
    if (!taxFree && grossInterest > 0) {
      formulaRows.push(
        <li key="tax">
          Tax: {yen(grossInterest)} × {(taxRateUsed * 100).toFixed(3)}% ={" "}
          {yen(Math.round(grossInterest * taxRateUsed))}
          {" → "}after tax: {yen(finalTotal)}
        </li>,
      );
    }
  }

  // Withdrawal formulas
  if (hasWithdrawal && withdrawalMode === "amount") {
    const gross = grossMonthlyExpense ?? monthlyWithdrawal!;
    const hasPension = monthlyPensionIncome > 0;
    const pensionStartsAfterWithdrawal =
      hasPension && pensionStartYear != null && pensionStartYear > withdrawalStartYear;

    // Pre-pension period (if pension starts after withdrawal)
    const prePensionYears = pensionStartsAfterWithdrawal
      ? Math.min(pensionStartYear - withdrawalStartYear, withdrawalYears)
      : 0;
    const postPensionYears = withdrawalYears - prePensionYears;

    if (prePensionYears > 0) {
      const prePensionNet = Math.max(gross - monthlyOtherIncome, 0);
      const prePensionAgeStart = currentAge != null ? currentAge + withdrawalStartYear : null;
      const prePensionAgeEnd =
        currentAge != null ? currentAge + withdrawalStartYear + prePensionYears : null;
      const ageLabel =
        prePensionAgeStart != null ? ` (age ${prePensionAgeStart}-${prePensionAgeEnd})` : "";
      formulaRows.push(
        <li key="pre-pension">
          Before pension{ageLabel}: {yen(gross)}
          {monthlyOtherIncome > 0 && <> - other {yen(monthlyOtherIncome)}</>}
          {" = "}
          {yen(prePensionNet)}/mo × {prePensionYears} yr
        </li>,
      );
    }

    if (hasPension && postPensionYears > 0) {
      const postPensionNet = Math.max(gross - monthlyPensionIncome - monthlyOtherIncome, 0);
      const postAgeStart =
        currentAge != null ? currentAge + withdrawalStartYear + prePensionYears : null;
      const postAgeEnd =
        currentAge != null ? currentAge + withdrawalStartYear + withdrawalYears : null;
      const ageLabel = postAgeStart != null ? ` (age ${postAgeStart}-${postAgeEnd})` : "";
      formulaRows.push(
        <li key="post-pension">
          After pension{ageLabel}: {yen(gross)} - pension {yen(monthlyPensionIncome)}
          {monthlyOtherIncome > 0 && <> - other {yen(monthlyOtherIncome)}</>}
          {" = "}
          {yen(postPensionNet)}/mo × {postPensionYears} yr
        </li>,
      );
    } else if (!hasPension) {
      formulaRows.push(
        <li key="net-withdrawal">
          Monthly out-of-pocket: {yen(gross)}
          {monthlyOtherIncome > 0 && (
            <>
              {" "}
              - other {yen(monthlyOtherIncome)} = {yen(Math.max(gross - monthlyOtherIncome, 0))}
            </>
          )}
        </li>,
      );
    }

    // Withdrawal rate (use first year's actual portfolio withdrawal)
    const firstYearNet =
      prePensionYears > 0
        ? Math.max(gross - monthlyOtherIncome, 0)
        : Math.max(gross - monthlyPensionIncome - monthlyOtherIncome, 0);
    const annualW = firstYearNet * 12;
    if (finalTotal > 0) {
      const wRate = (annualW / finalTotal) * 100;
      formulaRows.push(
        <li key="w-rate">
          First-year withdrawal rate: {yen(annualW)}/yr ÷ {yen(finalTotal)} = {wRate.toFixed(1)}%
        </li>,
      );
    }
  } else if (hasWithdrawal && withdrawalMode === "rate") {
    const startAsset = finalTotal;
    const firstYearW = Math.round((startAsset * withdrawalRate) / 100);
    formulaRows.push(
      <li key="rate-withdrawal">
        First-year withdrawal: {yen(startAsset)} × {withdrawalRate}% = {yen(firstYearW)}/yr (
        {yen(Math.round(firstYearW / 12))}/mo)
      </li>,
    );
  }

  parts.push(
    <details key="formula" className="mt-2">
      <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground transition-colors">
        Show calculation
      </summary>
      <ul className="mt-1.5 space-y-0.5 text-xs text-muted-foreground list-disc pl-4">
        {formulaRows}
      </ul>
    </details>,
  );

  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          {part}
        </Fragment>
      ))}
    </>
  );
}
