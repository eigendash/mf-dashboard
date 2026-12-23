"use client";

import { useState } from "react";
import { getCategoryColor } from "../../lib/colors";
import { formatCurrency, formatDate } from "../../lib/format";
import { displayLabel } from "../../lib/i18n-labels";
import { PieChart } from "../charts/pie-chart";
import { AmountDisplay } from "../ui/amount-display";
import { Badge } from "../ui/badge";
import {
  Dialog,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../ui/dialog";
import { Select } from "../ui/select";
import {
  calculateCompositionPercentage,
  isTransactionInCurrentMonth,
  sortCategoryTransactions,
  type TransactionSort,
} from "./transaction-stats-utils";

export interface CategoryTransaction {
  id: number;
  date: string;
  description: string | null;
  amount: number;
  accountName: string | null;
  category: string;
}

export interface CategoryBreakdown {
  name: string;
  value: number;
  categories: string[];
  transactions: CategoryTransaction[];
}

interface TransactionStatsClientProps {
  year: string;
  income: CategoryBreakdown[];
  expense: CategoryBreakdown[];
  showLabels?: boolean;
}

const sortOptions = [
  { value: "amount", label: "By amount" },
  { value: "date", label: "By date" },
];

export function TransactionStatsClient({
  year,
  income,
  expense,
  showLabels,
}: TransactionStatsClientProps) {
  const [selection, setSelection] = useState<{ type: "income" | "expense"; name: string } | null>(
    null,
  );
  const [sortBy, setSortBy] = useState<TransactionSort>("amount");

  const selectedData = selection ? (selection.type === "income" ? income : expense) : [];
  const selectedBreakdown = selectedData.find((breakdown) => breakdown.name === selection?.name);
  const selectedTotal = selectedData.reduce((sum, breakdown) => sum + breakdown.value, 0);
  const selectedTransactions = selectedBreakdown
    ? sortCategoryTransactions(selectedBreakdown.transactions, sortBy)
    : [];

  const select = (type: "income" | "expense", name: string) => {
    setSortBy("amount");
    setSelection((current) =>
      current?.type === type && current.name === name ? null : { type, name },
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-6 grid-cols-1 md:grid-cols-2">
        {income.length > 0 && (
          <PieChart
            title="Income by Category"
            data={income}
            height={280}
            showLabels={showLabels}
            useCustomColors={false}
            selectedName={selection?.type === "income" ? selection.name : undefined}
            onSelect={(name) => select("income", name)}
          />
        )}
        {expense.length > 0 && (
          <PieChart
            title="Expenses by Category"
            data={expense}
            height={280}
            showLabels={showLabels}
            selectedName={selection?.type === "expense" ? selection.name : undefined}
            onSelect={(name) => select("expense", name)}
          />
        )}
      </div>

      <Dialog
        open={Boolean(selection && selectedBreakdown)}
        onOpenChange={(open) => {
          if (!open) setSelection(null);
        }}
      >
        {selection && selectedBreakdown && (
          <DialogContent className="flex max-h-[85vh] w-[calc(100%-2rem)] max-w-3xl flex-col overflow-hidden p-0">
            <div className="flex items-center justify-between gap-4 border-b px-5 py-4 sm:px-6">
              <div>
                <DialogTitle className="leading-tight">
                  {year} {displayLabel(selectedBreakdown.name)} Details
                </DialogTitle>
                <DialogDescription className="sr-only">
                  Details of annual transactions in the {displayLabel(selectedBreakdown.name)}{" "}
                  category
                </DialogDescription>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Select
                  aria-label="Sort order"
                  className="w-28"
                  options={sortOptions}
                  value={sortBy}
                  onChange={(value) => setSortBy(value as TransactionSort)}
                />
                <DialogCloseButton ariaLabel="Close details" />
              </div>
            </div>

            <div className="grid shrink-0 grid-cols-2 gap-4 border-b px-5 py-4 sm:grid-cols-3 sm:px-6">
              <div>
                <p className="text-sm text-muted-foreground">Annual Total</p>
                <AmountDisplay
                  amount={selectedBreakdown.value}
                  type={selection.type}
                  size="xl"
                  weight="bold"
                />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Share</p>
                <p className="text-xl font-bold">
                  {calculateCompositionPercentage(selectedBreakdown.value, selectedTotal).toFixed(
                    1,
                  )}
                  %
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Transactions</p>
                <p className="text-xl font-bold">{selectedBreakdown.transactions.length}</p>
              </div>
            </div>

            <div className="min-h-0 space-y-5 overflow-y-auto p-5 sm:p-6">
              {(selectedBreakdown.categories.length > 1 ||
                selectedBreakdown.categories[0] !== selectedBreakdown.name) && (
                <div>
                  <p className="mb-2 text-sm font-medium">Included Categories</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedBreakdown.categories.map((category) => (
                      <Badge
                        key={category}
                        className="border text-foreground"
                        style={{
                          backgroundColor: `color-mix(in srgb, ${getCategoryColor(category)} 15%, transparent)`,
                          borderColor: getCategoryColor(category),
                        }}
                      >
                        {displayLabel(category)}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="divide-y divide-border rounded-lg border">
                {selectedTransactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between gap-3 p-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {transaction.description || "No description"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        <span
                          className={
                            isTransactionInCurrentMonth(transaction.date)
                              ? "font-semibold"
                              : undefined
                          }
                        >
                          {formatDate(transaction.date)}
                        </span>
                        {transaction.accountName
                          ? ` / ${displayLabel(transaction.accountName)}`
                          : ""}
                        {selectedBreakdown.categories.length > 1 ||
                        selectedBreakdown.categories[0] !== selectedBreakdown.name
                          ? ` / ${displayLabel(transaction.category)}`
                          : ""}
                      </p>
                    </div>
                    <span
                      className={
                        selection.type === "income"
                          ? "shrink-0 font-semibold text-income"
                          : "shrink-0 font-semibold text-expense"
                      }
                    >
                      {formatCurrency(transaction.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
