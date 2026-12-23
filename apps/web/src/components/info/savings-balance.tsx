import { Landmark } from "lucide-react";
import type { ReactNode } from "react";
import { formatMonth } from "../../lib/format";
import type { BalanceMonth } from "../../lib/savings";
import { AmountDisplay } from "../ui/amount-display";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-xl font-semibold">{children}</dd>
    </div>
  );
}

interface SavingsBalanceProps {
  /** All bank accounts together, now. */
  bankBalance: number;
  cardDebt: number;
  /** Projection for the shown month. Missing for past months and months too far ahead. */
  balance?: BalanceMonth;
}

/** Cash in the bank now and where it is heading. */
export function SavingsBalance({ bankBalance, cardDebt, balance }: SavingsBalanceProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle icon={Landmark}>Cash balance</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-6 lg:grid-cols-3">
          <Figure label="In the bank now">
            <AmountDisplay amount={bankBalance} type="balance" />
          </Figure>
          <Figure label="Owed on cards now">
            <AmountDisplay amount={-cardDebt} type="balance" />
          </Figure>
          {balance && (
            <Figure label={`Expected at the end of ${formatMonth(balance.month)}`}>
              <AmountDisplay amount={balance.end} type="balance" />
            </Figure>
          )}
        </dl>
      </CardContent>
    </Card>
  );
}
