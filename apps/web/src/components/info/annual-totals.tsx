import { AmountDisplay } from "../ui/amount-display";

interface AnnualTotalsProps {
  income: number;
  expense: number;
}

export function AnnualTotals({ income, expense }: AnnualTotalsProps) {
  return (
    <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
      <div className="bg-card border border-border rounded-xl p-4">
        <p className="text-sm text-muted-foreground">Total Income</p>
        <p className="mt-1">
          <AmountDisplay amount={income} type="income" size="2xl" weight="bold" />
        </p>
      </div>
      <div className="bg-card border border-border rounded-xl p-4">
        <p className="text-sm text-muted-foreground">Total Expenses</p>
        <p className="mt-1">
          <AmountDisplay amount={expense} type="expense" size="2xl" weight="bold" />
        </p>
      </div>
      <div className="bg-card border border-border rounded-xl p-4">
        <p className="text-sm text-muted-foreground">Net Cash Flow</p>
        <p className="mt-1">
          <AmountDisplay amount={income - expense} type="balance" size="2xl" weight="bold" />
        </p>
      </div>
    </div>
  );
}
