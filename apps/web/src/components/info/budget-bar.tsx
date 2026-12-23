"use client";

import { Meter } from "@base-ui/react/meter";
import type { BudgetStatus } from "../../lib/budget";
import { formatCurrency } from "../../lib/format";
import { cn } from "../../lib/utils";
import { BUDGET_STATUS } from "./budget-status";

const BAR_COLOR: Record<BudgetStatus, string> = {
  within: "bg-foreground/70",
  fast: "bg-warning-foreground",
  over: "bg-balance-negative/45",
  "no-data": "bg-muted-foreground",
};

interface BudgetBarProps {
  label: string;
  spent: number;
  total: number;
  status: BudgetStatus;
  /** Where spending "should" be by now, from 0 to 1. */
  marker?: number;
}

/** Spending against a limit. Over the limit, the bar continues past a line that marks the limit. */
export function BudgetBar({ label, spent, total, status, marker }: BudgetBarProps) {
  const scale = Math.max(total, spent, 1);
  const limitAt = (Math.max(total, 0) / scale) * 100;
  const isOver = spent > total;
  return (
    <Meter.Root
      aria-label={label}
      min={0}
      max={scale}
      value={Math.max(spent, 0)}
      getAriaValueText={() =>
        `${formatCurrency(spent)} of ${formatCurrency(total)}, ${BUDGET_STATUS[status].label}`
      }
    >
      <Meter.Track className="relative h-2 rounded-full bg-muted">
        <Meter.Indicator className={cn("h-full rounded-full", BAR_COLOR[status])} />
        {isOver && (
          <>
            <span
              aria-hidden="true"
              className="absolute inset-y-0 right-0 rounded-r-full bg-balance-negative"
              style={{ left: `${limitAt}%` }}
            />
            <span
              aria-hidden="true"
              className="absolute -inset-y-1 w-0.5 bg-foreground"
              style={{ left: `${limitAt}%` }}
            />
          </>
        )}
        {!isOver && marker !== undefined && marker > 0 && marker < 1 && (
          <span
            aria-hidden="true"
            className="absolute -inset-y-0.5 w-0.5 rounded bg-foreground ring-1 ring-card"
            style={{ left: `${marker * 100}%` }}
          />
        )}
      </Meter.Track>
    </Meter.Root>
  );
}
