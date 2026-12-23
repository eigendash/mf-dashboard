import { AlertTriangle, Info } from "lucide-react";
import { formatCurrency, formatDate } from "../../lib/format";
import type { BalanceMonth, BalanceRule } from "../../lib/savings";
import { Alert } from "../ui/alert";

interface SavingsNotesProps {
  today: string;
  /** Amount left this month, or null when it is not known. */
  left: number | null;
  assigned: number;
  rule: BalanceRule;
  balance?: BalanceMonth;
  /** Money in cash goals, and cash in the bank after card debt. */
  cashGoals: number;
  cashAfterCards: number;
}

/** Things to know before assigning money. */
export function SavingsNotes({
  today,
  left,
  assigned,
  rule,
  balance,
  cashGoals,
  cashAfterCards,
}: SavingsNotesProps) {
  const breach = balance?.breach;
  const isWaiting = rule.until !== undefined && today <= rule.until;
  const over = left === null ? 0 : assigned - Math.max(left, 0);

  return (
    <div className="space-y-3 empty:hidden">
      {breach && (
        <Alert icon={AlertTriangle} variant="warning">
          Your bank balance would be {formatCurrency(breach.balance)} on {formatDate(breach.date)},
          below the {formatCurrency(breach.required)} you want to keep.
        </Alert>
      )}
      {assigned > 0 && over > 0 && (
        <Alert icon={AlertTriangle} variant="warning">
          You assigned {formatCurrency(over)} more than is left. Lower some amounts below.
        </Alert>
      )}
      {cashGoals > 0 && cashGoals > cashAfterCards && (
        <Alert icon={Info} variant={isWaiting ? "default" : "warning"}>
          Your cash goals hold {formatCurrency(cashGoals)}. After card debt, your bank balance
          leaves {formatCurrency(cashAfterCards)}.
        </Alert>
      )}
      {isWaiting && rule.keep === undefined && (
        <Alert icon={Info}>
          You want to show a balance until {formatDate(rule.until!)}. Set the amount under Income
          &amp; bills to be warned before you go below it.
        </Alert>
      )}
    </div>
  );
}
