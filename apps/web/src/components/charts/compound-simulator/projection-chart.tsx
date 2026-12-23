"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_INITIAL_DIMENSION } from "../../../lib/chart";
import { formatCompactCurrency, formatCurrency } from "../../../lib/format";
import { chartTooltipStyle } from "../chart-tooltip";
import type { YearlyProjection } from "./calculate-compound";
import { formatYAxisAmount, getLabelMap } from "./compound-simulator-utils";

export interface ProjectionChartProps {
  projections: YearlyProjection[];
  taxFree: boolean;
  currentAge?: number;
  contributionYears: number;
  withdrawalStartYear: number;
  withdrawalYears: number;
  totalYears: number;
  milestones: number[];
  currentTotalAssets?: number;
}

/** Formats a projection year while rejecting unexpected Recharts label values. */
export function formatProjectionLabel(
  label: unknown,
  projections: ReadonlyArray<{
    year: number;
    isContributing?: boolean;
    isWithdrawing?: boolean;
  }>,
  currentAge?: number,
): string {
  if (typeof label !== "number" || !Number.isFinite(label)) return "";

  const entry = projections.find((projection) => projection.year === label);
  let phase = "";
  if (entry?.isContributing && entry.isWithdrawing) phase = "contributing + withdrawing";
  else if (entry?.isWithdrawing) phase = "withdrawing";

  const phaseSuffix = phase ? ` (${phase})` : "";
  if (currentAge != null) {
    return `Age ${currentAge + label} (year ${label}${phase ? ` · ${phase}` : ""})`;
  }
  return `Year ${label}${phaseSuffix}`;
}

export function ProjectionChart({
  projections,
  taxFree,
  currentAge,
  contributionYears,
  withdrawalStartYear,
  withdrawalYears,
  totalYears,
  milestones,
  currentTotalAssets,
}: ProjectionChartProps) {
  const labelMap = getLabelMap(taxFree);

  return (
    <>
      <ResponsiveContainer width="100%" height={300} initialDimension={CHART_INITIAL_DIMENSION}>
        <ComposedChart data={projections} margin={{ top: 20, right: 10, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis
            dataKey="year"
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) =>
              currentAge != null ? `Age ${currentAge + value}` : `Yr ${value}`
            }
          />
          <YAxis
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={formatYAxisAmount}
          />
          <Tooltip
            formatter={(value, name) => [
              formatCurrency(value as number),
              labelMap[name as string] ?? name,
            ]}
            labelFormatter={(label) => formatProjectionLabel(label, projections, currentAge)}
            contentStyle={chartTooltipStyle}
          />
          <Legend formatter={(value) => labelMap[value] ?? value} />
          <Area
            type="monotone"
            dataKey="principal"
            stackId="1"
            stroke="var(--color-chart-1)"
            fill="color-mix(in oklch, var(--color-chart-1) 30%, transparent)"
            name="principal"
          />
          <Area
            type="monotone"
            dataKey="interest"
            stackId="1"
            stroke="var(--color-chart-2)"
            fill="color-mix(in oklch, var(--color-chart-2) 40%, transparent)"
            name="interest"
          />
          <Area
            type="monotone"
            dataKey="tax"
            stackId="1"
            stroke="var(--color-chart-4)"
            fill="color-mix(in oklch, var(--color-chart-4) 35%, transparent)"
            name="tax"
          />
          {contributionYears > 0 && contributionYears < withdrawalStartYear && (
            <ReferenceLine
              x={contributionYears}
              stroke="var(--color-muted-foreground)"
              strokeDasharray="4 4"
              label={{
                value:
                  currentAge != null
                    ? `Contributions end (age ${currentAge + contributionYears})`
                    : "Contributions end",
                position: "top",
                fontSize: 11,
                fill: "var(--color-muted-foreground)",
              }}
            />
          )}
          {withdrawalYears > 0 && withdrawalStartYear < totalYears && (
            <ReferenceLine
              x={withdrawalStartYear}
              stroke="var(--color-muted-foreground)"
              strokeDasharray="4 4"
              label={{
                value:
                  currentAge != null
                    ? `Withdrawals start (age ${currentAge + withdrawalStartYear})`
                    : "Withdrawals start",
                position: "top",
                fontSize: 11,
                fill: "var(--color-muted-foreground)",
              }}
            />
          )}
          {milestones.map((m) => (
            <ReferenceLine
              key={m}
              y={m}
              stroke="var(--color-muted-foreground)"
              strokeDasharray="6 4"
              strokeOpacity={0.5}
              label={{
                value: formatCompactCurrency(m),
                position: "right",
                fontSize: 11,
                fill: "var(--color-muted-foreground)",
              }}
            />
          ))}
          {currentTotalAssets != null && (
            <ReferenceLine
              y={currentTotalAssets}
              stroke="var(--color-primary)"
              strokeDasharray="6 4"
              strokeOpacity={0.6}
              label={{
                value: "Current total assets",
                position: "insideBottomLeft",
                fontSize: 11,
                fill: "var(--color-primary)",
                offset: 6,
              }}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
      <p className="text-xs text-muted-foreground">
        * This chart shows nominal values (the actual future amounts). Changes in purchasing power
        due to inflation are not reflected.
      </p>
    </>
  );
}
