import { CreditCard } from "lucide-react";
import { formatCurrency, formatMonth } from "../../lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";

interface SavingsCardPaymentsProps {
  payments: { month: string; amount: number }[];
}

/** The card payments already scheduled for later months. */
export function SavingsCardPayments({ payments }: SavingsCardPaymentsProps) {
  if (payments.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle icon={CreditCard}>Card payments ahead</CardTitle>
        <CardDescription>All cards together. Edit them under Income &amp; bills.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 xl:grid-cols-8">
          {payments.map(({ month, amount }) => (
            <div key={month}>
              <dt className="text-sm text-muted-foreground">{formatMonth(month)}</dt>
              <dd className="font-medium tabular-nums">{formatCurrency(amount)}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
