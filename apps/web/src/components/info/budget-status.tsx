import { AlertTriangle, CheckCircle2, Gauge, Minus } from "lucide-react";
import type { BudgetStatus } from "../../lib/budget";
import { cn } from "../../lib/utils";

/** Status is always an icon plus words, never colour alone. */
export const BUDGET_STATUS = {
  within: { icon: CheckCircle2, label: "Within", text: "text-balance-positive" },
  fast: { icon: Gauge, label: "Ahead of pace", text: "text-warning-foreground" },
  over: { icon: AlertTriangle, label: "Over", text: "text-balance-negative" },
  "no-data": { icon: Minus, label: "No data", text: "text-muted-foreground" },
} as const;

interface BudgetStatusBadgeProps {
  status: BudgetStatus;
  label?: string;
  className?: string;
}

export function BudgetStatusBadge({ status, label, className }: BudgetStatusBadgeProps) {
  const { icon: Icon, label: fallback, text } = BUDGET_STATUS[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap",
        text,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {label ?? fallback}
    </span>
  );
}
