"use client";

import { ListOrdered } from "lucide-react";
import { Suspense, useRef } from "react";
import { formatCurrency, formatDate } from "../../../lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { Pagination } from "../../ui/pagination";
import { Select } from "../../ui/select";
import { useDateFilter } from "../date-filter-context";
import { TransactionDesktopView } from "./transaction-desktop-view";
import { TransactionFilters } from "./transaction-filters";
import { TransactionKpiSummary } from "./transaction-kpi-summary";
import { TransactionMobileView } from "./transaction-mobile-view";
import type { Transaction } from "./types";
import { useTransactionFiltering } from "./use-transaction-filtering";

function getDateRange(transactions: Transaction[]): { start: string; end: string } | null {
  if (transactions.length === 0) return null;

  let minDate = transactions[0].date;
  let maxDate = transactions[0].date;

  for (const t of transactions) {
    if (t.date < minDate) minDate = t.date;
    if (t.date > maxDate) maxDate = t.date;
  }

  return { start: minDate, end: maxDate };
}

function formatDateRange(range: { start: string; end: string }): string {
  return `${formatDate(range.start)} - ${formatDate(range.end)}`;
}

interface TransactionTableClientProps {
  transactions: Transaction[];
  pageSize?: number;
  isMonthView?: boolean;
  showYearSelector?: boolean;
  /** Every row is an expense: show one total and leave out the income figures and type filter. */
  expensesOnly?: boolean;
}

// The filters live in the URL, and reading it needs a Suspense boundary on prerendered pages.
export function TransactionTableClient(props: TransactionTableClientProps) {
  return (
    <Suspense>
      <TransactionTableView {...props} />
    </Suspense>
  );
}

function TransactionTableView({
  transactions,
  pageSize = 50,
  isMonthView = false,
  showYearSelector = false,
  expensesOnly = false,
}: TransactionTableClientProps) {
  const scrollTargetRef = useRef<HTMLDivElement>(null);
  const dateFilter = useDateFilter();
  const selectedDate = dateFilter?.selectedDate ?? null;
  const onDateChange = dateFilter?.onDateChange;

  const dateRange = getDateRange(transactions);

  const {
    searchText,
    selectedCategories,
    selectedSubCategory,
    selectedTypes,
    selectedAccounts,
    selectedYear,
    sortColumn,
    sortDirection,
    categories,
    categoryCount,
    accounts,
    accountCount,
    typeOptions,
    availableYears,
    paginatedTransactions,
    filteredAndSortedTransactions,
    kpi,
    totalPages,
    currentPage,
    handleSort,
    handleSearchChange,
    handleYearChange,
    handleCategoriesChange,
    handleTypesChange,
    handleAccountsChange,
    handleRemoveCategory,
    handleRemoveSubCategory,
    handleRemoveType,
    handleRemoveAccount,
    handleClearFilters,
    setCurrentPage,
  } = useTransactionFiltering({
    transactions,
    selectedDate,
    pageSize,
    yearFilterEnabled: showYearSelector,
  });

  const yearSelector =
    showYearSelector && selectedYear ? (
      <Select
        options={availableYears.map((year) => ({ value: year, label: `${year}` }))}
        value={selectedYear}
        onChange={handleYearChange}
        className="w-28"
        aria-label="Select year"
        textCenter
      />
    ) : null;

  return (
    <Card id="transactions" ref={scrollTargetRef} className="scroll-mt-20">
      <CardHeader
        className="pb-4"
        action={
          yearSelector ??
          (expensesOnly ? (
            <span className="text-sm text-muted-foreground tabular-nums">
              {kpi.count} {kpi.count === 1 ? "expense" : "expenses"},{" "}
              <span className="font-semibold text-expense">{formatCurrency(kpi.totalExpense)}</span>
            </span>
          ) : undefined) ??
          (!isMonthView && !selectedDate && dateRange ? (
            <span className="text-sm text-muted-foreground">{formatDateRange(dateRange)}</span>
          ) : undefined)
        }
      >
        <CardTitle icon={ListOrdered}>Transactions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!expensesOnly && <TransactionKpiSummary kpi={kpi} />}

        <TransactionFilters
          searchText={searchText}
          selectedCategories={selectedCategories}
          selectedSubCategory={selectedSubCategory}
          selectedTypes={selectedTypes}
          selectedAccounts={selectedAccounts}
          selectedDate={selectedDate}
          categories={categories}
          categoryCount={categoryCount}
          accounts={accounts}
          accountCount={accountCount}
          typeOptions={expensesOnly ? [] : typeOptions}
          onSearchChange={handleSearchChange}
          onCategoriesChange={handleCategoriesChange}
          onTypesChange={handleTypesChange}
          onAccountsChange={handleAccountsChange}
          onRemoveCategory={handleRemoveCategory}
          onRemoveSubCategory={handleRemoveSubCategory}
          onRemoveType={handleRemoveType}
          onRemoveAccount={handleRemoveAccount}
          onRemoveDate={() => onDateChange?.(null)}
          onClearAll={() => handleClearFilters(onDateChange)}
        />

        <TransactionDesktopView
          transactions={paginatedTransactions}
          sortColumn={sortColumn}
          sortDirection={sortDirection}
          onSort={handleSort}
          expensesOnly={expensesOnly}
        />

        <TransactionMobileView transactions={paginatedTransactions} />

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filteredAndSortedTransactions.length}
          onPageChange={setCurrentPage}
          scrollTargetRef={scrollTargetRef}
        />
      </CardContent>
    </Card>
  );
}
