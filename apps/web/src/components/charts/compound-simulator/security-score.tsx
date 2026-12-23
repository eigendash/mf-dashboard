import { formatCurrency } from "../../../lib/format";
import { MetricLabel } from "../../ui/metric-label";
import { getSecurityLabel, type SecurityLevel } from "./compound-simulator-utils";
import type { SensitivityRow } from "./simulate-monte-carlo";

const levelStyles: Record<SecurityLevel, string> = {
  safe: "text-balance-positive",
  caution: "text-warning-foreground",
  warning: "text-warning-foreground",
  danger: "text-expense",
};

const SAFE_THRESHOLD = 80;

interface SecurityScoreProps {
  score: number;
  currentMonthly: number;
  currentRate?: number;
  sensitivityRows: SensitivityRow[];
  onApplyMonthly?: (amount: number) => void;
  onApplyRate?: (rate: number) => void;
}

export function SecurityScore({
  score,
  currentMonthly,
  currentRate,
  sensitivityRows,
  onApplyMonthly,
  onApplyRate,
}: SecurityScoreProps) {
  const { label, level } = getSecurityLabel(score);
  const colorClass = levelStyles[level];

  const isRateMode = sensitivityRows.length > 0 && sensitivityRows[0].withdrawalRate != null;

  // Find the best suggestion to reach SAFE_THRESHOLD
  const safeRow =
    score < SAFE_THRESHOLD
      ? isRateMode
        ? sensitivityRows.find(
            (r) =>
              r.securityScore >= SAFE_THRESHOLD &&
              r.withdrawalRate != null &&
              r.withdrawalRate < (currentRate ?? 0),
          )
        : sensitivityRows.find(
            (r) => r.securityScore >= SAFE_THRESHOLD && r.monthlyContribution > currentMonthly,
          )
      : null;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <span className={`text-3xl font-bold tabular-nums ${colorClass}`}>{score}</span>
        <div>
          <div className={`text-sm font-semibold ${colorClass}`}>{label}</div>
          <MetricLabel
            title="Safety Score (0-100)"
            description={
              <div className="space-y-1.5">
                <p>Score based on a 5,000-run Monte Carlo simulation.</p>
                <p className="font-medium">How it is calculated</p>
                <ul className="list-disc space-y-0.5 pl-3">
                  <li>Base: (1 - depletion probability) x 100</li>
                  <li>
                    Deducted when the chance of ending below principal is high (up to -20 pts)
                  </li>
                  <li>Capped at 10 if the median is 0 (funds run out in half or more of runs)</li>
                </ul>
                <p>
                  This sensitivity table shows how the score changes when you vary
                  {isRateMode ? "the withdrawal rate." : "the monthly contribution."}
                </p>
              </div>
            }
          />
        </div>
        {score < SAFE_THRESHOLD && sensitivityRows.length > 0 && (
          <div className="w-full sm:w-auto sm:ml-auto">
            {safeRow ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {isRateMode && safeRow.withdrawalRate != null
                    ? `Lower the withdrawal rate to ${safeRow.withdrawalRate}% to be safe`
                    : `${formatCurrency(safeRow.monthlyContribution - currentMonthly, true)}/mo more needed`}
                </span>
                {isRateMode && safeRow.withdrawalRate != null && onApplyRate ? (
                  <button
                    type="button"
                    onClick={() => onApplyRate(safeRow.withdrawalRate!)}
                    className="shrink-0 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    Change to {safeRow.withdrawalRate}%
                  </button>
                ) : !isRateMode && onApplyMonthly ? (
                  <button
                    type="button"
                    onClick={() => onApplyMonthly(safeRow.monthlyContribution)}
                    className="shrink-0 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    Change to {formatCurrency(safeRow.monthlyContribution)}/mo
                  </button>
                ) : null}
              </div>
            ) : (
              <span className="text-xs text-muted-foreground">
                {isRateMode
                  ? "A substantial reduction in the withdrawal rate is needed"
                  : "A substantial increase in contributions or a review of living expenses is needed"}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
