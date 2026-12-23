import {
  getJstTodayIsoDate,
  getJstYearMonthKey,
  shiftYearMonthKey,
} from "@mf-dashboard/date-utils";
import type { Db } from "@mf-dashboard/db";
import { generateText, Output, stepCountIs } from "ai";
import { z } from "zod";
import { getModel } from "../config.js";
import type { AnalyticsInsights } from "../types.js";
import { createAnalysisTools } from "./analysis-tools.js";
import { createFinancialTools } from "./tools.js";

const insightsSchema = z.object({
  summary: z
    .string()
    .describe(
      "In English, 3-5 sentences on the most important change in the household finances and what it means. State total assets and the health score, then keep to the one or two points that matter most. Give one priority action only if something needs doing.",
    ),
  savingsInsight: z
    .string()
    .describe(
      "In English, 3-5 sentences on whether savings are sufficient and growing. Lead with whichever of emergency fund, liquidity and asset growth changed most; do not list them all. Leave income, expense and savings rate details to balanceInsight.",
    ),
  investmentInsight: z
    .string()
    .describe(
      "In English, 3-5 sentences on the main risk or opportunity in the investments. Prefer whichever of gains and losses, concentration and daily change affects a decision, and leave out the rest.",
    ),
  spendingInsight: z
    .string()
    .describe(
      "In English, 3-5 sentences on what moved total spending. Name the one to three categories with the largest effect in yen. Do not stress a large percentage on a small amount, and do not state a cause without evidence.",
    ),
  balanceInsight: z
    .string()
    .describe(
      "In English, 3-5 sentences on monthly cash flow: the result of the latest complete month and what drove it. Mention savings rate and income stability only as far as they help a decision. Leave emergency fund, liquidity and asset growth to savingsInsight.",
    ),
  liabilityInsight: z
    .string()
    .describe(
      "In English, 2-4 sentences on what matters about the debt: its total, its ratio to assets and its kind. If there is no problem, say so briefly and do not invent repayment advice.",
    ),
});

const STAGE1_SYSTEM_PROMPT = `You are a professional personal finance adviser.
Collect and analyse the data with the tools, then write a detailed **analysis memo** in English.

## About the data
Today is \${today}. The analysis covers complete months only (the current month, \${currentMonth}, is excluded).
The latest complete month is **\${latestConfirmedMonth}**. Name the months in every comparison (for example "\${latestConfirmedMonth} compared with \${previousMonth}").
Category, account and product names in the data are Japanese. Translate category names into English. Keep the name of a financial product in its usual English form where it has one.

## Required steps (do all of them)
1. getFinancialMetrics: overall metrics (savings, investments, spending, growth, balance, liabilities, health score)
2. analyzeMoMTrend: month-on-month change, streaks, acceleration, 3- and 6-month averages
3. analyzeSpendingComparison: spending by category against the 3-month average, anomalies, trend direction, change in share

## Recommended steps (if there is data)
4. analyzePortfolioRisk: concentration, daily change, unrealized gains and losses, risk level
5. analyzeSavingsTrajectory: change in emergency fund months, savings rate history, forecast for the 6-month goal
6. analyzeIncomeStability: coefficient of variation, stability class, outliers, linear trend
7. getLiabilityBreakdownByCategory: liabilities by category

## The memo (every section is required)

### Overview
- Total assets and health score (out of 100)
- The single most notable change, with the months named
- What overallTrend and acceleration mean

### Assets
- Emergency fund in months now. emergencyFundMonths already subtracts credit card balances from liquid assets
- previousEmergencyFundMonths is the same measure from the balances recorded a month ago. When it is null there is no earlier figure: write "no earlier figure" and do not estimate one, or say that the fund rose, fell or ran out
- direction and primaryFactor
- Forecast months until the 6-month goal, if it applies. It includes paying off the card balances
- Liquid assets as a share of total assets, and what that means
- Monthly asset growth rate and its yearly equivalent. growth.monthlyGrowthRate and growth.projectedAnnualRate are fractions: 0.012 means 1.2%
- growth.newlyLinkedAssets is money that was already there when an account was linked. It is left out of the growth rate; never call it growth, saving or income, and do not read the jump it leaves in the asset history as a gain
- Projected assets in 1, 3 and 5 years

### Investments
- Number of holdings, and how many show a gain or a loss
- Total unrealized gain or loss, in yen and as a percentage
- Share of the top three holdings, and the name and share of the largest
- The holding with the largest daily change
- What riskLevel and diversificationScore mean
- The holdings with the largest unrealized gain and loss

### Spending
- Total spending by month, with the difference in yen and as a percentage
- How many categories are anomalous or elevated
- The three largest increases against the 3-month average, in yen and as a percentage
- The three largest decreases, in the same way
- New categories, and categories whose share changed a lot

### Monthly balance
- Income, expenses and net income of the latest complete month
- Savings rate month by month, and against the 3- and 6-month averages
- Net income against the 3-month average
- Streaks
- Income stability class and coefficient of variation
- What moved the savings rate, on both the income and the spending side
- Outlier months, if any

### Liabilities
- Total liabilities and the debt-to-asset ratio (liabilities / total assets x 100)
- Amount and share by category
- Consumer debt (cards) separately from asset-building debt (mortgages)
- If there are none, say so

## Rules
- Give **specific figures** in every section
- Support any judgement with figures
- Compare with both the month before and the average
- Mark a possible cause as a hypothesis`;

const STAGE2_SYSTEM_PROMPT = `You are a professional personal finance adviser.
From the analysis memo, write a short, insightful text for each area. Write everything in English.

## Principles for every item
- Report only important facts that help the reader decide something
- State only what the memo or its figures confirm, and what follows directly from them
- Do not fill space with guesses, generalities or stock advice
- If nothing important changed, say there is no major change and give the reason. Do not invent a problem
- Each item must be clear on its own, in plain English, at first reading

## Style
- State the most important conclusion for the area in the first sentence
- Follow with the comparison or breakdown that supports it, using only the figures needed
- Add one practical suggestion at the end only if the reader should act. If things are healthy, name the condition to keep
- Write natural prose with no headings or labels. Do not start a sentence with a short label and a colon, such as "Conclusion:" or "Action:"
- Use 3-5 sentences, none of them long. One or two are enough when there is little to say, for example no debt
- Prefer importance to completeness. Do not repeat a figure or list small ones
- Give a percentage only where it helps the comparison
- If the data does not confirm a cause, separate the fact from what to check, for example "check the statement for a one-off payment"

## Benchmarks
- Emergency fund: 6 months or more is good, 3-6 needs attention, under 3 needs improvement. It is measured after paying off credit card balances
- Savings rate: 20% or more is good, 10-20% is average, under 10% needs improvement
- Health score: 80 or more is excellent, 60-79 is good, under 60 needs attention
- Debt-to-asset ratio: under 10% is healthy, 10-30% needs attention, over 30% needs improvement

## Required
- Name the month instead of writing "last month", for example "Food was 60.5% higher in January than in December"
- Write amounts as ¥1,234,567
- Compare values correctly and make the direction match the word: increase, decrease, improve, worsen
- Call a negative savings rate a deficit
- Explain an extreme percentage (for example -575%) in plain words, such as spending far above income
- Set targets that improve on the current figures
- Translate Japanese category names into English, and never print field names such as netIncome or savingsRate
- Keep savingsInsight to balances, reserves and growth, and balanceInsight to monthly income, expenses and savings rate. Do not repeat a figure in both
- Keep liabilityInsight to debt. If there is none, say briefly that this is healthy
- If the memo has no earlier emergency fund figure, give the current level only. Do not say it fell, is gone or used to be higher
- Do not add targets, extra saving or cuts unless the analysis calls for them

## Do not
- Only repeat figures
- Stop at "this is good" or "no problem"
- Be optimistic without evidence
- Invent anything the memo does not contain, including causes, future amounts and the effect of an improvement
- Hedge with phrases such as "it could be said that"`;

const LEADING_LABEL_PATTERN =
  /(^\s*|[.!?]\s+|\n\s*)(?:conclusion|key point|key takeaway|main point|comparison|interpretation|assessment|summary|action|recommendation|balance):\s*(\S)/gi;

function normalizeInsight(text: string): string {
  return text.replace(
    LEADING_LABEL_PATTERN,
    (_match, before: string, first: string) => before + first.toUpperCase(),
  );
}

export async function generateInsights(db: Db, groupId: string): Promise<AnalyticsInsights> {
  const dbTools = createFinancialTools(db, groupId);
  const analysisTools = createAnalysisTools(db, groupId);
  const allTools = { ...dbTools, ...analysisTools };

  const today = getJstTodayIsoDate();
  const currentMonth = getJstYearMonthKey(); // e.g. "2026-02"
  const latestConfirmedMonth = shiftYearMonthKey(currentMonth, -1); // e.g. "2026-01"
  const previousMonth = shiftYearMonthKey(currentMonth, -2); // e.g. "2025-12"

  const stage1System = STAGE1_SYSTEM_PROMPT.replaceAll("${today}", today)
    .replaceAll("${currentMonth}", currentMonth)
    .replaceAll("${latestConfirmedMonth}", latestConfirmedMonth)
    .replaceAll("${previousMonth}", previousMonth);

  // Stage 1: Data collection + analysis memo
  const stage1 = await generateText({
    model: getModel(),
    tools: allTools,
    stopWhen: stepCountIs(10),
    system: stage1System,
    prompt: `Today is ${today}. Collect and analyse the financial data, then write the detailed analysis memo.`,
  });

  const stage1ToolCalls = stage1.steps.flatMap((step) => step.toolCalls.map((tc) => tc.toolName));
  console.log(
    `[analytics] Stage 1 - Steps: ${stage1.steps.length}, Tool calls: ${stage1ToolCalls.length > 0 ? stage1ToolCalls.join(", ") : "none"}`,
  );

  const analysisMemo = stage1.text;

  // Stage 2: Structured insight generation from memo
  const stage2 = await generateText({
    model: getModel(),
    output: Output.object({ schema: insightsSchema }),
    system: STAGE2_SYSTEM_PROMPT,
    prompt: `Write the insight for each area from this analysis memo.\n\n${analysisMemo}`,
  });

  console.log(`[analytics] Stage 2 - Steps: ${stage2.steps.length}`);

  if (!stage2.output) {
    throw new Error("LLM did not produce structured output");
  }

  return {
    summary: normalizeInsight(stage2.output.summary),
    savingsInsight: normalizeInsight(stage2.output.savingsInsight),
    investmentInsight: normalizeInsight(stage2.output.investmentInsight),
    spendingInsight: normalizeInsight(stage2.output.spendingInsight),
    balanceInsight: normalizeInsight(stage2.output.balanceInsight),
    liabilityInsight: normalizeInsight(stage2.output.liabilityInsight),
  };
}
