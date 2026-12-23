import { Info } from "lucide-react";
import { formatDate } from "../../lib/format";
import { Alert } from "../ui/alert";
import { AmountDisplay } from "../ui/amount-display";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";

interface CashFlowComparisonYear {
  year: string;
  trueIncome: number;
  trueExpense: number;
  cashFlowIncome: number;
  cashFlowExpense: number;
}

interface TrueCashFlowNoteProps {
  through: string;
  years: CashFlowComparisonYear[];
}

export function TrueCashFlowNote({ through, years }: TrueCashFlowNoteProps) {
  return (
    <Alert icon={Info}>
      <p>
        <span className="font-medium">Snapshot through {formatDate(through)}.</span> Syncing does
        not update this page, and it always covers all accounts.
      </p>
      <Collapsible>
        <CollapsibleTrigger className="mt-1 text-muted-foreground hover:text-foreground">
          Why this differs from Cash Flow
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-3 space-y-3">
          <p className="max-w-prose text-muted-foreground">
            Cash Flow shows Money Forward as it is now. This page groups spending by what it was
            for: it counts the purchases behind card and pay-later bills instead of the bills, and
            adds purchases that Money Forward lacked at the time. Anything synced or edited after
            the snapshot appears only in Cash Flow.
          </p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Year</TableHead>
                <TableHead className="text-right">This page</TableHead>
                <TableHead className="text-right">Cash Flow</TableHead>
                <TableHead className="text-right">Difference</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {years.flatMap((item) =>
                [
                  { name: "income", here: item.trueIncome, there: item.cashFlowIncome },
                  { name: "expenses", here: item.trueExpense, there: item.cashFlowExpense },
                ].map(({ name, here, there }) => (
                  <TableRow key={`${item.year}-${name}`}>
                    <TableCell>
                      {item.year} {name}
                    </TableCell>
                    <TableCell className="text-right">
                      <AmountDisplay amount={here} />
                    </TableCell>
                    <TableCell className="text-right">
                      <AmountDisplay amount={there} />
                    </TableCell>
                    <TableCell className="text-right">
                      <AmountDisplay amount={here - there} showSign />
                    </TableCell>
                  </TableRow>
                )),
              )}
            </TableBody>
          </Table>
        </CollapsibleContent>
      </Collapsible>
    </Alert>
  );
}
