"use client";

import { TrendingUp } from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from "recharts";
import { buildZeroBasedTicks, CHART_INITIAL_DIMENSION } from "../../lib/chart";
import { semanticColors } from "../../lib/colors";
import { formatCompactCurrency, getShortMonth } from "../../lib/format";
import { buildGroupPath, type KnownPath } from "../../lib/url";
import { ChartTooltipContent } from "../charts/chart-tooltip";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

interface MonthlySummary {
  month: string;
  totalIncome: number;
  totalExpense: number;
}

interface MonthlyIncomeExpenseChartProps {
  data: MonthlySummary[];
  groupId?: string;
  /** Page path that holds the month pages opened by clicking a bar */
  path?: KnownPath;
}

export function MonthlyIncomeExpenseChartClient({
  data,
  groupId,
  path = "cf",
}: MonthlyIncomeExpenseChartProps) {
  const router = useRouter();

  // Create a map of existing data by month
  const dataMap = new Map(data.map((d) => [d.month, d]));

  // Generate last 12 months
  const now = new Date();
  const months: string[] = [];
  for (let i = 11; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    months.push(month);
  }

  // Build chart data with 12 months, filling missing months with 0
  const chartData = months.map((month) => {
    const d = dataMap.get(month);
    const income = d?.totalIncome ?? 0;
    const expense = d?.totalExpense ?? 0;
    return {
      month: getShortMonth(month),
      originalMonth: month,
      income,
      expense: -expense,
      balance: income - expense,
    };
  });

  const handleBarClick = (originalMonth: string) => {
    router.push(buildGroupPath(groupId, `${path}/${originalMonth}`) as Route);
  };

  // Calculate Y axis domain based on actual income and expense ranges
  const maxIncome = Math.max(...chartData.map((d) => d.income), 1);
  const maxExpense = Math.max(...chartData.map((d) => Math.abs(d.expense)), 1);

  const ticks = buildZeroBasedTicks(-maxExpense, maxIncome);

  const formatYAxis = formatCompactCurrency;

  // Custom tooltip
  const CustomTooltip = ({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: Array<{ value: number; dataKey: string }>;
  }) => {
    if (!active || !payload || payload.length === 0) return null;

    const income = payload.find((p) => p.dataKey === "income")?.value ?? 0;
    const expense = Math.abs(payload.find((p) => p.dataKey === "expense")?.value ?? 0);
    const balance = payload.find((p) => p.dataKey === "balance")?.value ?? 0;

    const formatValue = (val: number) => `¥${Math.round(val).toLocaleString("en-US")}`;

    return (
      <ChartTooltipContent>
        <div className="flex justify-between gap-4">
          <span className="text-muted-foreground font-bold">Income</span>
          <span className="font-bold" style={{ color: semanticColors.income }}>
            {formatValue(income)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-muted-foreground font-bold">Expenses</span>
          <span className="font-bold" style={{ color: semanticColors.expense }}>
            {formatValue(expense)}
          </span>
        </div>
        <div className="flex justify-between gap-4 mt-1 pt-1 border-t">
          <span className="text-muted-foreground font-bold">Net</span>
          <span
            className="font-bold"
            style={{
              color: balance >= 0 ? semanticColors.balancePositive : semanticColors.balanceNegative,
            }}
          >
            {balance >= 0 ? "" : "-"}
            {formatValue(Math.abs(balance))}
          </span>
        </div>
      </ChartTooltipContent>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle icon={TrendingUp}>Monthly Income & Expenses</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350} initialDimension={CHART_INITIAL_DIMENSION}>
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
            stackOffset="sign"
          >
            <XAxis
              dataKey="month"
              tick={{ fontSize: 12, fill: "var(--color-muted-foreground)", fontWeight: 500 }}
              tickLine={false}
              axisLine={{ stroke: "var(--color-border)" }}
            />
            <YAxis
              tick={{ fontSize: 12, fill: "var(--color-muted-foreground)", fontWeight: 500 }}
              tickLine={false}
              axisLine={{ stroke: "var(--color-border)" }}
              tickFormatter={formatYAxis}
              ticks={ticks}
              domain={[ticks[0], ticks[ticks.length - 1]]}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              align="right"
              verticalAlign="bottom"
              content={() => (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: 16,
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {[
                    { label: "Income", color: semanticColors.income },
                    { label: "Expenses", color: semanticColors.expense },
                    { label: "Net", color: semanticColors.balancePositive },
                  ].map(({ label, color }) => (
                    <span key={label} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          backgroundColor: color,
                          borderRadius: label === "Net" ? "50%" : 0,
                          display: "inline-block",
                        }}
                      />
                      {label}
                    </span>
                  ))}
                </div>
              )}
            />
            <ReferenceLine y={0} stroke="var(--color-muted-foreground)" strokeWidth={1} />
            <Bar
              dataKey="income"
              fill={semanticColors.income}
              fillOpacity={0.85}
              stackId="stack"
              barSize={40}
              cursor="pointer"
              onClick={(data) =>
                handleBarClick((data as unknown as { originalMonth: string }).originalMonth)
              }
            />
            <Bar
              dataKey="expense"
              fill={semanticColors.expense}
              fillOpacity={0.85}
              stackId="stack"
              barSize={40}
              cursor="pointer"
              onClick={(data) =>
                handleBarClick((data as unknown as { originalMonth: string }).originalMonth)
              }
            />
            <Line
              type="linear"
              dataKey="balance"
              stroke={semanticColors.balancePositive}
              strokeWidth={2.5}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
