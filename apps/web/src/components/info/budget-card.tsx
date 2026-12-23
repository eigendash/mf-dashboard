import { Target } from "lucide-react";
import type { BudgetLineView, BudgetView } from "../../lib/budget";
import { formatCurrency } from "../../lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { BudgetBar } from "./budget-bar";
import { BudgetStatusBadge } from "./budget-status";

const MAX_LINES = 3;

/** How far spending is past its limit; a yearly budget is compared with its allowance so far. */
function overshoot({ mode, spent, limit, year }: BudgetLineView): number {
  return mode === "yearly" ? year.spent - year.allowanceToDate : spent - limit;
}

interface BudgetCardProps {
  view: Pick<BudgetView, "lines" | "monthOverall" | "day" | "daysInMonth">;
  href: string;
}

export function BudgetCard({ view, href }: BudgetCardProps) {
  const { monthOverall } = view;
  const remaining = monthOverall.limit - monthOverall.spent;
  const attention = view.lines
    .filter((line) => line.group === "day-to-day" && ["over", "fast"].includes(line.status))
    .sort((a, b) => overshoot(b) - overshoot(a));

  return (
    <Card href={href}>
      <CardHeader>
        <CardTitle icon={Target}>Budget</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <p className="text-2xl font-semibold tabular-nums">
            {formatCurrency(Math.abs(remaining))}{" "}
            <span className="text-sm font-normal text-muted-foreground">
              {remaining < 0 ? "over" : "left"} this month
            </span>
          </p>
          <BudgetBar
            label="Monthly budgets"
            spent={monthOverall.spent}
            total={monthOverall.limit}
            status={monthOverall.status}
            marker={view.day / view.daysInMonth}
          />
          <p className="text-sm text-muted-foreground tabular-nums">
            {formatCurrency(monthOverall.spent)} of {formatCurrency(monthOverall.limit)}
          </p>
        </div>
        {attention.length > 0 && (
          <ul className="space-y-1.5 border-t pt-3 text-sm">
            {attention.slice(0, MAX_LINES).map((line) => (
              <li key={line.id} className="flex items-center justify-between gap-3">
                <span className="truncate">{line.label}</span>
                <BudgetStatusBadge status={line.status} />
              </li>
            ))}
            {attention.length > MAX_LINES && (
              <li className="text-muted-foreground">{attention.length - MAX_LINES} more</li>
            )}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
