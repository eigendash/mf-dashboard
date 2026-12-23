import { CircleHelp } from "lucide-react";
import type { ReactNode } from "react";
import { formatCompactCurrency, formatCurrency } from "../../../lib/format";
import { MetricLabel } from "../../ui/metric-label";
import { Tooltip as UiTooltip } from "../../ui/tooltip";
import type { YearlyProjection } from "./calculate-compound";
import type { DrawdownPercentile } from "./compound-simulator-types";
import { SecurityScore } from "./security-score";
import { SensitivityTable } from "./sensitivity-table";
import type { MonteCarloResult, SensitivityRow } from "./simulate-monte-carlo";
import { TimelinePhaseChips } from "./timeline";

export interface SummaryPanelProps {
  withdrawalYears: number;
  contributionYears: number;
  withdrawalStartYear: number;
  currentYear: number;
  currentAge?: number;
  taxFree: boolean;
  contributionEnd?: YearlyProjection;
  securityScore: number;
  monthlyContribution: number;
  withdrawalRate: number;
  sensitivityRows: SensitivityRow[];
  sensitivityTableRows: SensitivityRow[];
  onApplyMonthly: (amount: number) => void;
  onApplyRate: (rate: number) => void;
  drawdownPercentile: DrawdownPercentile;
  onDrawdownPercentileChange: (value: DrawdownPercentile) => void;
  mcDrawdownEndValue?: number;
  totalWithdrawalAmount: number;
  monteCarlo: MonteCarloResult;
  summary: ReactNode | null;
}

export function SummaryPanel({
  withdrawalYears,
  contributionYears,
  withdrawalStartYear,
  currentYear,
  currentAge,
  taxFree,
  contributionEnd,
  securityScore,
  monthlyContribution,
  withdrawalRate,
  sensitivityRows,
  sensitivityTableRows,
  onApplyMonthly,
  onApplyRate,
  drawdownPercentile,
  onDrawdownPercentileChange,
  mcDrawdownEndValue,
  totalWithdrawalAmount,
  monteCarlo,
  summary,
}: SummaryPanelProps) {
  return (
    <>
      <div className="rounded-lg bg-muted/50 p-4 space-y-4">
        {withdrawalYears > 0 && (
          <SecurityScore
            score={securityScore}
            currentMonthly={monthlyContribution}
            currentRate={withdrawalRate}
            sensitivityRows={sensitivityRows}
            onApplyMonthly={onApplyMonthly}
            onApplyRate={onApplyRate}
          />
        )}
        {withdrawalYears > 0 && (
          <SensitivityTable
            rows={sensitivityTableRows}
            currentMonthly={monthlyContribution}
            currentRate={withdrawalRate}
          />
        )}
        <TimelinePhaseChips
          contributionYears={contributionYears}
          withdrawalStartYear={withdrawalStartYear}
          withdrawalYears={withdrawalYears}
          currentYear={currentYear}
          currentAge={currentAge}
        />

        <div className={`grid gap-4 grid-cols-2 ${taxFree ? "md:grid-cols-3" : "md:grid-cols-4"}`}>
          <div>
            <MetricLabel
              title="Total principal"
              description="Initial investment + total monthly contributions"
            />
            <div className="text-lg font-semibold">
              {formatCurrency(contributionEnd?.principal ?? 0)}
            </div>
          </div>
          <div>
            <MetricLabel
              title={taxFree ? "Gains" : "Gains (after tax)"}
              description={
                taxFree
                  ? "Profit earned through compounding (tax-free)"
                  : "Profit earned through compounding, minus taxes"
              }
            />
            <div className="text-lg font-semibold text-balance-positive">
              {formatCurrency(contributionEnd?.interest ?? 0)}
            </div>
          </div>
          {!taxFree && (
            <div>
              <MetricLabel
                title="Tax"
                description={
                  <>
                    Gains × 20.315%
                    <br />
                    (Income tax 15.315% + resident tax 5%)
                  </>
                }
              />
              <div className="text-lg font-semibold text-expense">
                {formatCurrency(contributionEnd?.tax ?? 0)}
              </div>
            </div>
          )}
          <div>
            <MetricLabel
              title={taxFree ? "Total" : "Total after tax"}
              description={
                taxFree ? "Total principal + gains" : "Total principal + gains (after tax)"
              }
            />
            <div className="text-lg font-semibold">
              {formatCurrency(contributionEnd?.total ?? 0)}
            </div>
          </div>
        </div>

        {withdrawalYears > 0 && (
          <>
            <div className="border-t pt-4" />
            <PercentileSelector value={drawdownPercentile} onChange={onDrawdownPercentileChange} />
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div>
                <MetricLabel
                  title="Remaining balance after withdrawals"
                  description="Result of a 5,000-run Monte Carlo simulation. Shows the remaining balance for the selected percentile"
                />
                <div className="text-lg font-semibold">
                  {formatCurrency(mcDrawdownEndValue ?? 0)}
                </div>
              </div>
              <div>
                <MetricLabel
                  title="Total withdrawn"
                  description="Sum of each year's withdrawals (take-home amount, before tax)"
                />
                <div className="text-lg font-semibold text-expense">
                  {formatCurrency(totalWithdrawalAmount)}
                </div>
              </div>
              <div>
                <MetricLabel
                  title="Probability of loss"
                  description="Probability of not recovering the invested principal. The share of the 5,000 simulations in which the remaining balance plus cumulative withdrawals ended below the principal invested"
                />
                <div
                  className={`text-lg font-semibold ${
                    monteCarlo.failureProbability > 0.2
                      ? "text-expense"
                      : monteCarlo.failureProbability > 0.05
                        ? "text-warning-foreground"
                        : "text-balance-positive"
                  }`}
                >
                  {(monteCarlo.failureProbability * 100).toFixed(1)}%
                </div>
              </div>
              <div>
                <MetricLabel
                  title="Depletion probability"
                  description={
                    <div className="space-y-1.5">
                      <p>
                        Probability that funds run out completely. The share of the 5,000
                        simulations in which funds hit zero during the withdrawal period.
                      </p>
                      <p className="font-medium">What raises depletion risk</p>
                      <ul className="list-disc space-y-0.5 pl-3">
                        {!taxFree && (
                          <li>
                            Taxes are withdrawn on top of the take-home amount, raising the
                            effective withdrawal rate
                          </li>
                        )}
                        <li>
                          Real return = nominal return − inflation − σ²/2, so it is lower than the
                          headline yield
                        </li>
                        <li>Principal shrinks when the withdrawal rate exceeds the real return</li>
                        <li>Over horizons beyond 30 years, the impact of downturns accumulates</li>
                      </ul>
                      <p className="text-muted-foreground">
                        The 4% rule assumes mostly US equities, a 30-year horizon, and pre-tax
                        figures
                      </p>
                    </div>
                  }
                />
                <div
                  className={`text-lg font-semibold ${
                    monteCarlo.depletionProbability > 0.2
                      ? "text-expense"
                      : monteCarlo.depletionProbability > 0.05
                        ? "text-warning-foreground"
                        : "text-balance-positive"
                  }`}
                >
                  {(monteCarlo.depletionProbability * 100).toFixed(1)}%
                </div>
              </div>
            </div>
            {monteCarlo.distribution.length > 1 && (
              <DistributionBars
                distribution={monteCarlo.distribution}
                selectedValue={mcDrawdownEndValue ?? 0}
              />
            )}
          </>
        )}
      </div>

      {summary && (
        <div className="rounded-lg border bg-muted/30 p-4 text-sm leading-relaxed">{summary}</div>
      )}
    </>
  );
}

function PercentileSelector({
  value,
  onChange,
}: {
  value: DrawdownPercentile;
  onChange: (value: DrawdownPercentile) => void;
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      <span className="mr-1 text-xs text-muted-foreground">Pessimistic</span>
      {(["p10", "p25", "p50", "p75", "p90"] as const).map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          className={`px-2 py-0.5 text-xs rounded transition-colors ${
            value === p
              ? "bg-primary text-primary-foreground"
              : "bg-muted-foreground/10 text-muted-foreground hover:bg-muted-foreground/20"
          }`}
        >
          {p}
        </button>
      ))}
      <span className="ml-1 text-xs text-muted-foreground">Optimistic</span>
      <UiTooltip
        content="p50 (median) means half of the scenarios end at or above this value. p10 is close to the worst case and p90 is close to the best case"
        aria-label="About percentiles"
      >
        <CircleHelp className="ml-1 h-3.5 w-3.5 text-muted-foreground/60" />
      </UiTooltip>
    </div>
  );
}

function DistributionBars({
  distribution,
  selectedValue,
}: {
  distribution: MonteCarloResult["distribution"];
  selectedValue: number;
}) {
  const bins = distribution.filter((b) => b.count > 0);
  const maxCount = Math.max(...bins.map((b) => b.count));
  const activeBinIdx = findActiveDistributionBin(bins, selectedValue);

  return (
    <div className="mt-4">
      <p className="mb-2 text-xs font-medium text-muted-foreground">
        Distribution of assets at the end of the simulation (5,000 paths)
      </p>
      <div key={distribution.map((b) => b.count).join(",")} className="space-y-0.5">
        {bins.map((bin, i) => {
          const pct = (bin.count / 5000) * 100;
          const isActive = i === activeBinIdx;
          const isLastBin = !bin.isDepleted && i === bins.length - 1;
          const label = bin.isDepleted
            ? "¥0 (depleted)"
            : isLastBin
              ? `${formatBin(bin.rangeEnd)}+`
              : `≤${formatBin(bin.rangeEnd)}`;
          return (
            <div key={i} className="flex items-center gap-2 text-xs">
              <span
                className={`w-20 shrink-0 text-right tabular-nums ${isActive ? "font-semibold text-foreground" : "text-muted-foreground"}`}
              >
                {label}
              </span>
              <div className="h-3.5 flex-1 overflow-hidden rounded-sm bg-muted/30">
                <div
                  className={`h-full origin-left rounded-sm ${
                    bin.isDepleted ? "bg-destructive" : isActive ? "bg-primary" : "bg-primary/40"
                  }`}
                  style={{
                    width: `${maxCount > 0 ? (bin.count / maxCount) * 100 : 0}%`,
                    animation: `grow-bar 0.6s ease-out ${i * 40}ms both`,
                  }}
                />
              </div>
              <span
                className={`w-10 shrink-0 text-right tabular-nums ${isActive ? "font-semibold text-foreground" : "text-muted-foreground"}`}
              >
                {pct >= 1 ? `${pct.toFixed(0)}%` : pct > 0 ? "<1%" : "0%"}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function findActiveDistributionBin(
  bins: MonteCarloResult["distribution"],
  selectedValue: number,
): number {
  for (let idx = 0; idx < bins.length; idx++) {
    const bin = bins[idx];
    if (bin.isDepleted && selectedValue <= 0) return idx;
    if (!bin.isDepleted) {
      const prevEnd = idx > 0 && !bins[idx - 1].isDepleted ? bins[idx - 1].rangeEnd : 0;
      if (selectedValue > prevEnd && selectedValue <= bin.rangeEnd) return idx;
    }
  }
  return bins.length > 0 ? bins.length - 1 : -1;
}

function formatBin(value: number): string {
  return formatCompactCurrency(value);
}
