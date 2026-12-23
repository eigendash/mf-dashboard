"use client";

import { ResponsiveSankey } from "@nivo/sankey";
import { GitBranch } from "lucide-react";
import { useEffect, useState } from "react";
import { getCategoryColor, semanticColors } from "../../lib/colors";
import { displayLabel } from "../../lib/i18n-labels";
import { ChartTooltipContent } from "../charts/chart-tooltip";
import { AmountDisplay } from "../ui/amount-display";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { EmptyState } from "../ui/empty-state";
import { calculateFlowPercentage } from "./sankey-diagram-utils";

interface SankeyDiagramClientProps {
  income: Array<{ category: string; amount: number }>;
  expense: Array<{ category: string; amount: number }>;
  height?: number;
  /** Horizontal space for node labels */
  labelMargin?: number;
}

export function SankeyDiagramClient({
  income,
  expense,
  height = 600,
  labelMargin = 210,
}: SankeyDiagramClientProps) {
  const totalIncome = income.reduce((sum, i) => sum + i.amount, 0);
  const totalExpense = expense.reduce((sum, e) => sum + e.amount, 0);
  const balance = totalIncome - totalExpense;
  const totalFlow = Math.max(totalIncome, totalExpense);

  if (totalIncome === 0 && totalExpense === 0) {
    return <EmptyState icon={GitBranch} title="Cash Flow" message="Not enough data" />;
  }

  // Build 3-column sankey data
  // Column 1: 収入カテゴリ (individual income sources)
  // Column 2: 収入支出 (central total)
  // Column 3: 支出カテゴリ (individual expense categories) + 収支
  // Note: Use ASCII-only IDs for Safari SVG gradient compatibility
  const buildSankeyData = () => {
    const nodes: Array<{ id: string; color: string }> = [];
    const links: Array<{ source: string; target: string; value: number }> = [];
    const labelMap = new Map<string, string>();

    const centralNodeId = "n-central";
    const balanceNodeId = "n-balance";
    const deficitNodeId = "n-deficit";

    labelMap.set(centralNodeId, "Income & Expenses");
    labelMap.set(balanceNodeId, "Net");
    labelMap.set(deficitNodeId, "Deficit");

    // Column 1: Income categories → Column 2: central
    income.forEach((item, index) => {
      const nodeId = `n-in-${index}`;
      labelMap.set(nodeId, displayLabel(item.category));
      nodes.push({
        id: nodeId,
        color: semanticColors.income,
      });
      links.push({
        source: nodeId,
        target: centralNodeId,
        value: item.amount,
      });
    });

    // Column 2: central (収入支出)
    nodes.push({ id: centralNodeId, color: semanticColors.transfer });

    // Handle balance (positive = savings, negative = deficit)
    if (balance > 0) {
      // Positive balance: central → balance
      nodes.push({ id: balanceNodeId, color: semanticColors.balancePositive });
      links.push({
        source: centralNodeId,
        target: balanceNodeId,
        value: balance,
      });
    } else if (balance < 0) {
      // Deficit: Need additional source to fund expenses
      nodes.push({ id: deficitNodeId, color: semanticColors.balanceNegative });
      links.push({
        source: deficitNodeId,
        target: centralNodeId,
        value: Math.abs(balance),
      });
    }

    // Column 3: central → Expense categories
    expense.forEach((item, index) => {
      // A flow cannot be negative; the total above still nets the amount.
      if (item.amount < 0) return;
      const nodeId = `n-out-${index}`;
      labelMap.set(nodeId, displayLabel(item.category));
      nodes.push({
        id: nodeId,
        color: getCategoryColor(item.category),
      });
      links.push({
        source: centralNodeId,
        target: nodeId,
        value: item.amount,
      });
    });

    return { nodes, links, labelMap };
  };

  const sankeyData = buildSankeyData();

  // Animate on mount: start with zero-value links, then transition to real data
  const initialData = {
    nodes: sankeyData.nodes,
    links: sankeyData.links.map((l) => ({ ...l, value: 1 })),
  };
  const [data, setData] = useState(initialData);

  useEffect(() => {
    const id = requestAnimationFrame(() =>
      setData({ nodes: sankeyData.nodes, links: sankeyData.links }),
    );
    return () => cancelAnimationFrame(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Color mapping for nodes
  const nodeColorMap = new Map(sankeyData.nodes.map((n) => [n.id, n.color]));

  // Custom label for nodes
  const getLabel = (id: string) => {
    return sankeyData.labelMap.get(id) || id;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle icon={GitBranch}>Cash Flow</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
          <div className="rounded-lg border p-3 sm:p-4">
            <div className="text-sm text-muted-foreground">Total Income</div>
            <AmountDisplay
              amount={totalIncome}
              type="income"
              size="2xl"
              weight="bold"
              className="text-lg sm:text-2xl"
            />
          </div>
          <div className="rounded-lg border p-3 sm:p-4">
            <div className="text-sm text-muted-foreground">Total Expenses</div>
            <AmountDisplay
              amount={totalExpense}
              type="expense"
              size="2xl"
              weight="bold"
              className="text-lg sm:text-2xl"
            />
          </div>
          <div className="rounded-lg border p-3 sm:p-4">
            <div className="text-sm text-muted-foreground">{balance >= 0 ? "Net" : "Deficit"}</div>
            <AmountDisplay
              amount={balance}
              type="balance"
              size="2xl"
              weight="bold"
              className="text-lg sm:text-2xl"
            />
          </div>
        </div>

        {/* Sankey diagram */}
        {/* Scrollable Sankey content must be focusable for Safari keyboard access. */}
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
        <section className="overflow-x-auto" aria-label="Cash flow diagram" tabIndex={0}>
          <div className="min-w-150" style={{ height }}>
            <ResponsiveSankey
              data={data}
              ariaLabel="Cash flow diagram"
              margin={{ top: 20, right: labelMargin, bottom: 20, left: labelMargin }}
              align="justify"
              colors={(node) => nodeColorMap.get(node.id as string) || "#6b7280"}
              nodeOpacity={1}
              nodeHoverOpacity={1}
              nodeThickness={20}
              nodeSpacing={24}
              nodeBorderWidth={0}
              nodeBorderRadius={3}
              linkOpacity={0.5}
              linkHoverOpacity={0.8}
              linkContract={3}
              enableLinkGradient={true}
              labelPosition="outside"
              labelOrientation="horizontal"
              labelPadding={16}
              labelTextColor="var(--color-foreground)"
              // The default "multiply" turns the flows black on a dark card.
              linkBlendMode="normal"
              label={(node) => {
                const id = node.id as string;
                // Every flow passes through the middle, so its label says nothing.
                if (id === "n-central") return "";
                const label = getLabel(id);
                const value = node.value || 0;
                const pct = calculateFlowPercentage(value, totalFlow);

                return `${label} ${pct}%`;
              }}
              nodeTooltip={({ node }) => (
                <ChartTooltipContent>
                  <strong>{getLabel(node.id as string)}</strong>
                  <br />
                  <AmountDisplay amount={node.value || 0} />
                </ChartTooltipContent>
              )}
              linkTooltip={({ link }) => (
                <ChartTooltipContent>
                  <strong>{getLabel(link.source.id as string)}</strong>
                  {" → "}
                  <strong>{getLabel(link.target.id as string)}</strong>
                  <br />
                  <AmountDisplay amount={link.value} />
                </ChartTooltipContent>
              )}
            />
          </div>
        </section>
      </CardContent>
    </Card>
  );
}
