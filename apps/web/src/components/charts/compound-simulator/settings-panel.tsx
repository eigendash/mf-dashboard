"use client";

import { formatCurrency } from "../../../lib/format";
import { FormField } from "../../ui/form-field";
import { MetricLabel } from "../../ui/metric-label";
import { NumberField } from "../../ui/number-field";
import { Select } from "../../ui/select";
import { Slider } from "../../ui/slider";
import { Switch } from "../../ui/switch";
import type { PortfolioContext, WithdrawalMode } from "./compound-simulator-types";
import { PRODUCT_PRESETS } from "./product-presets";
import { InteractiveTimelineBar } from "./timeline";

export interface SettingsPanelProps {
  currentAge?: number;
  onCurrentAgeChange: (value: number | undefined) => void;
  contributionYears: number;
  onContributionYearsChange: (value: number) => void;
  withdrawalStartYear: number;
  onWithdrawalStartYearChange: (value: number) => void;
  withdrawalYears: number;
  onWithdrawalYearsChange: (value: number) => void;
  selectedPreset: string;
  onPresetChange: (value: string) => void;
  initialAmount: number;
  onInitialAmountChange: (value: number) => void;
  monthlyContribution: number;
  onMonthlyContributionChange: (value: number) => void;
  annualReturnRate: number;
  onAnnualReturnRateChange: (value: number) => void;
  expenseRatio: number;
  onExpenseRatioChange: (value: number) => void;
  inflationRate: number;
  onInflationRateChange: (value: number) => void;
  volatility: number;
  onVolatilityChange: (value: number) => void;
  withdrawalMode: WithdrawalMode;
  onWithdrawalModeChange: (value: WithdrawalMode) => void;
  withdrawalRate: number;
  onWithdrawalRateChange: (value: number) => void;
  fixedMonthlyWithdrawal: number;
  onFixedMonthlyWithdrawalChange: (value: number) => void;
  initialAnnualWithdrawal: number;
  initialMonthlyWithdrawal: number;
  monthlyWithdrawalForSummary: number;
  adjustedMonthlyPension: number;
  basePension: number;
  onBasePensionChange: (value: number) => void;
  pensionStartAge: number;
  onPensionStartAgeChange: (value: number) => void;
  monthlyOtherIncome: number;
  onMonthlyOtherIncomeChange: (value: number) => void;
  taxFree: boolean;
  onTaxFreeChange: (value: boolean) => void;
  inflationAdjustedWithdrawal: boolean;
  onInflationAdjustedWithdrawalChange: (value: boolean) => void;
  portfolioContext?: PortfolioContext;
}

export function SettingsPanel({
  currentAge,
  onCurrentAgeChange,
  contributionYears,
  onContributionYearsChange,
  withdrawalStartYear,
  onWithdrawalStartYearChange,
  withdrawalYears,
  onWithdrawalYearsChange,
  selectedPreset,
  onPresetChange,
  initialAmount,
  onInitialAmountChange,
  monthlyContribution,
  onMonthlyContributionChange,
  annualReturnRate,
  onAnnualReturnRateChange,
  expenseRatio,
  onExpenseRatioChange,
  inflationRate,
  onInflationRateChange,
  volatility,
  onVolatilityChange,
  withdrawalMode,
  onWithdrawalModeChange,
  withdrawalRate,
  onWithdrawalRateChange,
  fixedMonthlyWithdrawal,
  onFixedMonthlyWithdrawalChange,
  initialAnnualWithdrawal,
  initialMonthlyWithdrawal,
  monthlyWithdrawalForSummary,
  adjustedMonthlyPension,
  basePension,
  onBasePensionChange,
  pensionStartAge,
  onPensionStartAgeChange,
  monthlyOtherIncome,
  onMonthlyOtherIncomeChange,
  taxFree,
  onTaxFreeChange,
  inflationAdjustedWithdrawal,
  onInflationAdjustedWithdrawalChange,
  portfolioContext,
}: SettingsPanelProps) {
  return (
    <div className="rounded-lg border p-4 space-y-4">
      <FormField
        label="Current age"
        htmlFor="simulator-current-age"
        className="sm:max-w-48"
        description="When set, charts and the summary are shown by age and pension settings are enabled"
      >
        <NumberField
          id="simulator-current-age"
          value={currentAge}
          onValueChange={(v) => onCurrentAgeChange(v ?? undefined)}
          min={0}
          max={100}
          step={1}
          suffix="yrs"
        />
      </FormField>
      <InteractiveTimelineBar
        contributionYears={contributionYears}
        withdrawalStartYear={withdrawalStartYear}
        withdrawalYears={withdrawalYears}
        onContributionYearsChange={onContributionYearsChange}
        onWithdrawalStartYearChange={onWithdrawalStartYearChange}
        onWithdrawalYearsChange={onWithdrawalYearsChange}
        currentAge={currentAge}
      />

      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Contribution settings</h2>
        <div className="w-36">
          <Select
            options={PRODUCT_PRESETS.map((p) => ({
              value: p.value,
              label: p.label,
            }))}
            value={selectedPreset}
            onChange={onPresetChange}
            aria-label="Product preset"
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        <FormField
          label="Initial investment"
          htmlFor="simulator-initial-amount"
          description="Lump sum invested up front. You can also start from 0 and only contribute monthly"
        >
          <NumberField
            id="simulator-initial-amount"
            value={initialAmount}
            onValueChange={(v) => onInitialAmountChange(v ?? 0)}
            min={0}
            step={10000}
            largeStep={100000}
            suffix="JPY"
          />
        </FormField>

        <FormField
          label="Monthly contribution"
          htmlFor="simulator-monthly-contribution"
          description="Fixed amount contributed every month"
        >
          <NumberField
            id="simulator-monthly-contribution"
            value={monthlyContribution}
            onValueChange={(v) => onMonthlyContributionChange(v ?? 0)}
            min={0}
            step={1000}
            largeStep={10000}
            suffix={contributionYears === 0 ? undefined : "JPY"}
            disabled={contributionYears === 0}
          />
          {portfolioContext?.monthlyContributionSource && (
            <p className="text-xs text-muted-foreground">
              {portfolioContext.monthlyContributionSource}
            </p>
          )}
        </FormField>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <MetricLabel
              title="Expected return"
              description={
                <div className="space-y-1.5">
                  <p>Enter the annual total return, including reinvested dividends.</p>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b">
                        <th className="pb-1 text-left font-medium">Index</th>
                        <th className="pb-1 text-right font-medium">Historical average</th>
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      <tr>
                        <td>S&amp;P 500 (with dividends)</td>
                        <td className="text-right">~10%</td>
                      </tr>
                      <tr>
                        <td>Global equities (with dividends)</td>
                        <td className="text-right">~7-8%</td>
                      </tr>
                      <tr>
                        <td>Balanced (60% stocks / 40% bonds)</td>
                        <td className="text-right">~5-6%</td>
                      </tr>
                      <tr>
                        <td>Bond-heavy</td>
                        <td className="text-right">~2-4%</td>
                      </tr>
                    </tbody>
                  </table>
                  <p className="text-xs text-muted-foreground">
                    * Past performance does not guarantee future results
                  </p>
                </div>
              }
            />
            <span className="text-sm font-semibold text-primary">{annualReturnRate}%</span>
          </div>
          <Slider
            value={annualReturnRate}
            onValueChange={onAnnualReturnRateChange}
            min={0}
            max={15}
            step={0.5}
            aria-label="Expected return"
            ticks={[
              { value: 0, label: "0%" },
              { value: 5, label: "5%" },
              { value: 10, label: "10%" },
              { value: 15, label: "15%" },
            ]}
          />
          {portfolioContext?.annualReturnRateSource && (
            <p className="text-xs text-muted-foreground">
              {portfolioContext.annualReturnRateSource}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <MetricLabel
              title="Expense ratio"
              description={
                <div className="space-y-1.5">
                  <p>
                    Annual cost of running a fund. It is deducted from the expected return to
                    calculate the net return.
                  </p>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b">
                        <th className="pb-1 text-left font-medium">Fund</th>
                        <th className="pb-1 text-right font-medium">Expense ratio</th>
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      <tr>
                        <td>eMAXIS Slim All-World Equity</td>
                        <td className="text-right">0.05775%</td>
                      </tr>
                      <tr>
                        <td>eMAXIS Slim S&amp;P 500</td>
                        <td className="text-right">0.0814%</td>
                      </tr>
                      <tr>
                        <td>SBI V S&amp;P 500</td>
                        <td className="text-right">0.0938%</td>
                      </tr>
                      <tr>
                        <td>Tawara No-Load Developed Country Equity</td>
                        <td className="text-right">0.0989%</td>
                      </tr>
                    </tbody>
                  </table>
                  <p className="text-xs text-muted-foreground">* Tax included, as of 2026</p>
                </div>
              }
            />
            <span className="text-sm text-right">
              <span className="font-semibold text-primary">{expenseRatio}%</span>
              <span className="text-xs text-muted-foreground">
                (net {(annualReturnRate - expenseRatio).toFixed(1)}%)
              </span>
            </span>
          </div>
          <Slider
            value={expenseRatio}
            onValueChange={onExpenseRatioChange}
            min={0}
            max={3}
            step={0.01}
            aria-label="Expense ratio"
            ticks={[
              { value: 0, label: "0%" },
              { value: 1, label: "1%" },
              { value: 2, label: "2%" },
              { value: 3, label: "3%" },
            ]}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <MetricLabel
              title="Inflation rate"
              description="Affects what today's ¥1,000,000 will be worth in the future. Japan's recent inflation rate is about 2-3%. It is subtracted from the nominal return to get the real return, and the Monte Carlo simulation is shown in purchasing-power (real) terms"
            />
            <span className="text-sm font-semibold text-primary">{inflationRate}%</span>
          </div>
          <Slider
            value={inflationRate}
            onValueChange={onInflationRateChange}
            min={0}
            max={10}
            step={0.5}
            aria-label="Inflation rate"
            ticks={[
              { value: 0, label: "0%" },
              { value: 5, label: "5%" },
              { value: 10, label: "10%" },
            ]}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <MetricLabel
              title="Volatility"
              description={
                <div className="space-y-1.5">
                  <p>
                    Annualized price fluctuation. The higher the value, the wider the spread of
                    returns.
                  </p>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b">
                        <th className="pb-1 text-left font-medium">Asset class</th>
                        <th className="pb-1 text-right font-medium">Typical range</th>
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      <tr>
                        <td>Global equities (MSCI ACWI)</td>
                        <td className="text-right">14-17%</td>
                      </tr>
                      <tr>
                        <td>Developed-market equities (e.g. S&amp;P 500)</td>
                        <td className="text-right">15-19%</td>
                      </tr>
                      <tr>
                        <td>Balanced (60% stocks / 40% bonds)</td>
                        <td className="text-right">8-11%</td>
                      </tr>
                      <tr>
                        <td>Bond-heavy</td>
                        <td className="text-right">3-8%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              }
            />
            <span className="text-sm font-semibold text-primary">{volatility}%</span>
          </div>
          <Slider
            value={volatility}
            onValueChange={onVolatilityChange}
            min={5}
            max={30}
            step={1}
            aria-label="Volatility"
            ticks={[
              { value: 5, label: "5%" },
              { value: 10, label: "10%" },
              { value: 20, label: "20%" },
              { value: 30, label: "30%" },
            ]}
          />
        </div>
      </div>

      <h2 className="text-base font-semibold">Withdrawal settings</h2>
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            {withdrawalMode === "rate" ? (
              <MetricLabel
                title="Annual withdrawal rate"
                description={
                  <div className="space-y-1.5">
                    <p>
                      The first-year withdrawal is set as assets at the start of withdrawals ×
                      withdrawal rate, then increased each year with inflation (based on the Trinity
                      Study).
                    </p>
                    <table className="w-full text-xs">
                      <tbody>
                        <tr>
                          <td className="pr-2 text-muted-foreground">Year 1</td>
                          <td>Starting assets × withdrawal rate</td>
                        </tr>
                        <tr>
                          <td className="pr-2 text-muted-foreground">Year N</td>
                          <td>
                            Year-1 amount × (1 + inflation rate)
                            <sup>N</sup>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                    {!taxFree && (
                      <>
                        <p className="font-medium">Impact of taxes</p>
                        <p>
                          You receive the set withdrawal rate as take-home pay, but the gains
                          portion is taxed (20.315%) when withdrawn. Because the tax is also drawn
                          from the portfolio, the actual withdrawal rate from the portfolio is
                          higher than the set value.
                        </p>
                        <p>
                          Example: 4% withdrawal rate, 30% gain ratio
                          <br />→ 4% take-home + tax (4% × 30% × 20.315%) ≈ 4.2% effective
                        </p>
                      </>
                    )}
                    <p>
                      This assumes mostly US equities and pre-tax figures, so in Japan it is
                      considered safer to keep the rate around 3% to allow for taxes (20.315%) and
                      currency risk.
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      Monte Carlo results are shown inflation-adjusted (real terms)
                    </p>
                  </div>
                }
              />
            ) : (
              <MetricLabel
                title="Total monthly living expenses"
                description={
                  <div className="space-y-1.5">
                    <p>
                      Monthly consumption spending (actual amounts for food, housing, utilities,
                      etc.), excluding taxes and social insurance premiums. After subtracting
                      pension (take-home) and other income, the remainder is withdrawn from the
                      portfolio
                    </p>
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b">
                          <th className="pb-1 text-left font-medium">Level</th>
                          <th className="pb-1 text-right font-medium">Single</th>
                          <th className="pb-1 text-right font-medium">Couple</th>
                        </tr>
                      </thead>
                      <tbody className="tabular-nums">
                        <tr>
                          <td>Minimum</td>
                          <td className="text-right">¥120K</td>
                          <td className="text-right">¥239K</td>
                        </tr>
                        <tr>
                          <td>Average</td>
                          <td className="text-right">¥149K</td>
                          <td className="text-right">¥257K</td>
                        </tr>
                        <tr>
                          <td>Comfortable</td>
                          <td className="text-right">¥200K</td>
                          <td className="text-right">¥391K</td>
                        </tr>
                      </tbody>
                    </table>
                    <p className="text-xs text-muted-foreground">
                      * Based on the Ministry of Internal Affairs and Communications Household
                      Survey (2024) and the Life Insurance Culture Center survey (FY2025)
                    </p>
                  </div>
                }
              />
            )}
            <div className="flex items-center gap-1">
              <button
                type="button"
                className={`rounded-md px-2 py-0.5 text-xs font-medium transition-colors ${
                  withdrawalMode === "amount"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
                onClick={() => onWithdrawalModeChange("amount")}
              >
                Amount
              </button>
              <button
                type="button"
                className={`rounded-md px-2 py-0.5 text-xs font-medium transition-colors ${
                  withdrawalMode === "rate"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
                onClick={() => onWithdrawalModeChange("rate")}
              >
                Percent
              </button>
            </div>
          </div>
          {withdrawalMode === "rate" ? (
            <>
              <NumberField
                value={withdrawalRate}
                onValueChange={(v) => onWithdrawalRateChange(v ?? 0)}
                min={0}
                max={20}
                step={0.5}
                suffix="%"
                aria-label="Annual withdrawal rate"
              />
              <p className="text-xs text-muted-foreground">
                Year-1 annual{" "}
                <span className="font-semibold">~{formatCurrency(initialAnnualWithdrawal)}</span> (
                {formatCurrency(initialMonthlyWithdrawal)}/mo)
              </p>
              {currentAge != null && (adjustedMonthlyPension > 0 || monthlyOtherIncome > 0) && (
                <p className="text-xs text-muted-foreground">
                  Withdrawal {formatCurrency(monthlyWithdrawalForSummary)}/mo ={" "}
                  {formatCurrency(initialMonthlyWithdrawal)} - pension{" "}
                  {formatCurrency(adjustedMonthlyPension)}
                  {monthlyOtherIncome > 0 && <> - other {formatCurrency(monthlyOtherIncome)}</>}
                </p>
              )}
            </>
          ) : (
            <>
              <NumberField
                value={fixedMonthlyWithdrawal}
                onValueChange={(v) => onFixedMonthlyWithdrawalChange(v ?? 0)}
                min={0}
                step={10000}
                largeStep={50000}
                suffix="JPY"
                aria-label="Total monthly living expenses"
              />
              <p className="text-xs text-muted-foreground">
                Annual {formatCurrency(fixedMonthlyWithdrawal * 12)}
              </p>
              {currentAge != null && (adjustedMonthlyPension > 0 || monthlyOtherIncome > 0) && (
                <p className="text-xs font-medium text-muted-foreground">
                  Withdrawal{" "}
                  {formatCurrency(
                    Math.max(
                      fixedMonthlyWithdrawal - adjustedMonthlyPension - monthlyOtherIncome,
                      0,
                    ),
                  )}
                  /mo = {formatCurrency(fixedMonthlyWithdrawal)} - pension{" "}
                  {formatCurrency(adjustedMonthlyPension)}
                  {monthlyOtherIncome > 0 && <> - other {formatCurrency(monthlyOtherIncome)}</>}
                </p>
              )}
            </>
          )}
        </div>
        <div className="space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <MetricLabel
                title="Monthly pension (at age 65)"
                description="Enter the pre-tax gross amount; an 85% take-home rate is applied automatically. The average Employees' Pension benefit is about ¥146,000/month, and about ¥58,000/month for the National Pension only (Ministry of Health, Labour and Welfare statistics)"
              />
              <div className="flex items-center gap-1">
                {[
                  {
                    type: "single" as const,
                    label: "Single",
                    pension: 146_000,
                  },
                  {
                    type: "couple" as const,
                    label: "Couple",
                    pension: 292_000,
                  },
                ].map(({ type, label, pension }) => (
                  <button
                    key={type}
                    type="button"
                    disabled={currentAge == null}
                    onClick={() => onBasePensionChange(pension)}
                    className={`rounded-md px-2 py-0.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      basePension === pension
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <NumberField
              value={basePension}
              onValueChange={(v) => onBasePensionChange(v ?? 0)}
              min={0}
              step={10000}
              largeStep={50000}
              suffix={currentAge == null ? undefined : "JPY"}
              aria-label="Monthly pension (at age 65)"
              disabled={currentAge == null}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <MetricLabel
                title="Pension start age"
                description={
                  <div className="space-y-1">
                    <p>Early (age 60-64): -0.4% per month</p>
                    <p>Deferred (age 66-75): +0.7% per month</p>
                    <p>Age 65 is the standard start age</p>
                  </div>
                }
              />
              <span className="text-sm font-semibold text-primary">Age {pensionStartAge}</span>
            </div>
            <Slider
              value={pensionStartAge}
              onValueChange={onPensionStartAgeChange}
              min={60}
              max={75}
              step={1}
              aria-label="Pension start age"
              disabled={currentAge == null}
              ticks={[
                { value: 60, label: "60" },
                { value: 65, label: "65" },
                { value: 70, label: "70" },
                { value: 75, label: "75" },
              ]}
            />
          </div>
          {currentAge == null ? (
            <p className="text-xs text-destructive">Set your age to enable the pension</p>
          ) : (
            <p className="text-xs font-medium text-muted-foreground">
              Take-home {formatCurrency(adjustedMonthlyPension)}/mo (
              {Math.round((adjustedMonthlyPension / (basePension || 1)) * 100)}% of gross, after
              tax)
            </p>
          )}
        </div>
        <FormField
          label="Other monthly income"
          htmlFor="simulator-monthly-other-income"
          description="Take-home amount from part-time work, rental income, etc. Always applied from the start of withdrawals"
        >
          <NumberField
            id="simulator-monthly-other-income"
            value={monthlyOtherIncome}
            onValueChange={(v) => onMonthlyOtherIncomeChange(v ?? 0)}
            min={0}
            step={10000}
            largeStep={50000}
            suffix="JPY"
          />
        </FormField>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="flex items-center gap-3">
          <Switch
            checked={!taxFree}
            onCheckedChange={(v) => onTaxFreeChange(!v)}
            aria-label="Include taxes in calculation"
          />
          <MetricLabel
            title="Include taxes in calculation"
            description="Simulate with the tax on investment gains (20.315%) included"
          />
        </div>
        {withdrawalMode === "amount" && (
          <div className="flex items-center gap-3">
            <Switch
              checked={inflationAdjustedWithdrawal}
              onCheckedChange={onInflationAdjustedWithdrawalChange}
              aria-label="Index withdrawals to inflation"
            />
            <MetricLabel
              title="Index withdrawals to inflation"
              description={
                <div className="space-y-1">
                  <p>
                    When ON, the withdrawal amount increases each year by the inflation rate (
                    {inflationRate}%) to maintain purchasing power.
                  </p>
                  <p>
                    When OFF, the withdrawal amount stays fixed in nominal terms, so its real
                    purchasing power declines each year.
                  </p>
                </div>
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
