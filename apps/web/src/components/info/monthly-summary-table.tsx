import type { Route } from "next";
import Link from "next/link";
import { formatMonth, formatPercent } from "../../lib/format";
import { AmountDisplay } from "../ui/amount-display";
import { Card } from "../ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";

interface MonthlySummaryTableProps {
  months: Array<{ month: string; totalIncome: number; totalExpense: number }>;
  /** Page path that holds the month pages. */
  basePath: string;
}

export function MonthlySummaryTable({ months, basePath }: MonthlySummaryTableProps) {
  return (
    <Card className="overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-6">Month</TableHead>
            <TableHead className="text-right">Income</TableHead>
            <TableHead className="text-right">Expenses</TableHead>
            <TableHead className="text-right">Net</TableHead>
            <TableHead className="pr-6 text-right">Saved</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {months.map(({ month, totalIncome, totalExpense }) => {
            const net = totalIncome - totalExpense;
            return (
              <TableRow key={month}>
                <TableCell className="pl-6">
                  <Link
                    href={`${basePath}/${month}/` as Route}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {formatMonth(month)}
                  </Link>
                </TableCell>
                <TableCell className="text-right">
                  <AmountDisplay amount={totalIncome} type="income" />
                </TableCell>
                <TableCell className="text-right">
                  <AmountDisplay amount={totalExpense} type="expense" />
                </TableCell>
                <TableCell className="text-right">
                  <AmountDisplay amount={net} type="balance" weight="semibold" />
                </TableCell>
                <TableCell className="pr-6 text-right text-muted-foreground tabular-nums">
                  {totalIncome > 0 ? formatPercent((net / totalIncome) * 100, 0) : "–"}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
