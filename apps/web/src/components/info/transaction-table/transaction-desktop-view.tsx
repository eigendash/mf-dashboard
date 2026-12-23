import { getCategoryColor } from "../../../lib/colors";
import { formatDate } from "../../../lib/format";
import { displayLabel } from "../../../lib/i18n-labels";
import { cn } from "../../../lib/utils";
import { AmountDisplay } from "../../ui/amount-display";
import { EmptyState } from "../../ui/empty-state";
import { SortableTableHead } from "../../ui/sortable-table-head";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "../../ui/table";
import { TypeBadge } from "../../ui/type-badge";
import type { SortColumn, Transaction } from "./types";

interface TransactionDesktopViewProps {
  transactions: Transaction[];
  sortColumn: SortColumn;
  sortDirection: "asc" | "desc";
  onSort: (column: string) => void;
  /** Leaves out the type column and the category colours, which only main categories have. */
  expensesOnly?: boolean;
}

export function TransactionDesktopView({
  transactions,
  sortColumn,
  sortDirection,
  onSort,
  expensesOnly = false,
}: TransactionDesktopViewProps) {
  // Scrollable table content must be focusable for keyboard panning.
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <section className="hidden md:block overflow-x-auto" aria-label="Transactions" tabIndex={0}>
      <Table>
        <TableHeader>
          <TableRow>
            <SortableTableHead
              column="date"
              label="Date"
              currentSort={sortColumn}
              currentDirection={sortDirection}
              onSort={onSort}
            />
            <SortableTableHead
              column="description"
              label="Description"
              currentSort={sortColumn}
              currentDirection={sortDirection}
              onSort={onSort}
            />
            <SortableTableHead
              column="category"
              label="Category"
              currentSort={sortColumn}
              currentDirection={sortDirection}
              onSort={onSort}
            />
            {!expensesOnly && (
              <SortableTableHead
                column="type"
                label="Type"
                currentSort={sortColumn}
                currentDirection={sortDirection}
                onSort={onSort}
              />
            )}
            <SortableTableHead
              column="accountName"
              label="Institution"
              currentSort={sortColumn}
              currentDirection={sortDirection}
              onSort={onSort}
            />
            <SortableTableHead
              column="amount"
              label="Amount"
              currentSort={sortColumn}
              currentDirection={sortDirection}
              onSort={onSort}
              className="text-right [&>button]:ml-auto"
            />
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.length > 0 ? (
            transactions.map((transaction) => (
              <TableRow
                key={transaction.id}
                className={cn(transaction.isTransfer && "bg-muted/30")}
              >
                <TableCell className="whitespace-nowrap">{formatDate(transaction.date)}</TableCell>
                <TableCell className="max-w-[300px] truncate">
                  {transaction.description || "-"}
                </TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-2">
                    {!expensesOnly && (
                      <span
                        aria-hidden="true"
                        className="size-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor: getCategoryColor(transaction.category ?? "振替"),
                        }}
                      />
                    )}
                    {displayLabel(transaction.category ?? "振替")}
                  </span>
                </TableCell>
                {!expensesOnly && (
                  <TableCell>
                    <TypeBadge type={transaction.type} isTransfer={transaction.isTransfer} />
                  </TableCell>
                )}
                <TableCell className="text-sm text-muted-foreground">
                  {displayLabel(transaction.accountName) || "-"}
                </TableCell>
                <TableCell className="text-right">
                  <AmountDisplay
                    amount={transaction.amount}
                    type={
                      transaction.type === "income"
                        ? "income"
                        : transaction.type === "expense"
                          ? "expense"
                          : "neutral"
                    }
                    className={transaction.isTransfer ? "text-transfer" : undefined}
                  />
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={expensesOnly ? 5 : 6}>
                <EmptyState message="No transactions found" />
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </section>
  );
}
