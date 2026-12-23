import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  readTransactionFilters,
  writeTransactionFilters,
  type TransactionFilterState,
} from "../../../lib/transaction-filter-params";
import {
  countBy,
  filterTransactions,
  filterTransactionsByYear,
  sortTransactions,
} from "../../../lib/transaction-utils";
import type { SortColumn, Transaction, TransactionKpi } from "./types";

interface UseTransactionFilteringOptions {
  transactions: Transaction[];
  selectedDate: string | null;
  pageSize: number;
  yearFilterEnabled?: boolean;
}

const TYPE_OPTIONS = ["income", "expense", "transfer"];

function getAvailableYears(transactions: Transaction[]): string[] {
  return Array.from(
    new Set(transactions.map((transaction) => transaction.date.substring(0, 4))),
  ).sort((a, b) => b.localeCompare(a));
}

function getSortedCountMap<T>(
  items: T[],
  getKey: (item: T) => string,
): { keys: string[]; countMap: Map<string, number> } {
  const countMap = countBy(items, getKey);
  const keys = Array.from(countMap.keys()).sort(
    (a, b) => (countMap.get(b) ?? 0) - (countMap.get(a) ?? 0),
  );
  return { keys, countMap };
}

function computeTransactionKpi(transactions: Transaction[]): TransactionKpi {
  let totalIncome = 0;
  let totalExpense = 0;
  let count = 0;
  const expenseAmounts: number[] = [];

  for (const t of transactions) {
    // 計算対象外のトランザクションはKPIから除外
    if (t.isExcludedFromCalculation) continue;

    if (t.type === "income") {
      totalIncome += t.amount;
      count++;
    } else if (t.type === "expense") {
      totalExpense += t.amount;
      // Offsets (negative expenses) reduce the total but are not purchases.
      if (t.amount >= 0) expenseAmounts.push(t.amount);
      count++;
    }
  }

  // 中央値計算
  let medianExpense = 0;
  if (expenseAmounts.length > 0) {
    const sorted = [...expenseAmounts].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    medianExpense =
      sorted.length % 2 === 0 ? Math.floor((sorted[mid - 1] + sorted[mid]) / 2) : sorted[mid];
  }

  return {
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    count,
    medianExpense,
  };
}

/** Filter state kept in the URL, so a filtered view survives tab changes, reloads and sharing. */
function useFilterState(onExternalChange: () => void) {
  // null outside the app router (unit tests); the filters are then plain state.
  const searchParams = useSearchParams() as URLSearchParams | null;
  const [filters, setFilters] = useState(() => readTransactionFilters(searchParams));
  // Several changes can happen before the next render.
  const latest = useRef(filters);
  const query = searchParams?.toString() ?? null;
  // Queries this component wrote that the router has not reported back yet.
  const written = useRef<string[]>([]);

  useEffect(() => {
    if (query === null) return;
    const index = written.current.indexOf(query);
    if (index >= 0) {
      written.current = written.current.slice(index + 1);
      return;
    }
    if (written.current.length > 0) return;
    latest.current = readTransactionFilters(new URLSearchParams(query));
    setFilters(latest.current);
    onExternalChange();
    // Only a changed URL matters here.
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (changes: Partial<TransactionFilterState>) => {
    const next = { ...latest.current, ...changes };
    latest.current = next;
    setFilters(next);
    if (searchParams === null) return;
    const current = new URLSearchParams(window.location.search);
    const before = current.toString();
    const after = writeTransactionFilters(current, next);
    if (after === before) return;
    written.current.push(after);
    const { pathname, hash } = window.location;
    window.history.replaceState(null, "", `${pathname}${after ? `?${after}` : ""}${hash}`);
  };

  return [filters, update] as const;
}

export function useTransactionFiltering({
  transactions,
  selectedDate,
  pageSize,
  yearFilterEnabled = false,
}: UseTransactionFilteringOptions) {
  const availableYears = useMemo(() => getAvailableYears(transactions), [transactions]);
  const [currentPage, setCurrentPage] = useState(0);
  const [filters, updateFilters] = useFilterState(() => setCurrentPage(0));
  const {
    searchText,
    categories: selectedCategories,
    subCategory: selectedSubCategory,
    types: selectedTypes,
    accounts: selectedAccounts,
    year: preferredYear,
  } = filters;
  let selectedYear: string | null = null;
  if (yearFilterEnabled) {
    selectedYear =
      preferredYear && availableYears.includes(preferredYear)
        ? preferredYear
        : (availableYears[0] ?? null);
  }
  const [sortColumn, setSortColumn] = useState<SortColumn>("date");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const transactionsInSelectedYear = useMemo(
    () => filterTransactionsByYear(transactions, selectedYear),
    [transactions, selectedYear],
  );

  // Get unique categories with count, sorted by count descending
  const { keys: categories, countMap: categoryCount } = useMemo(
    () => getSortedCountMap(transactionsInSelectedYear, (t) => t.category ?? "振替"),
    [transactionsInSelectedYear],
  );

  // Get unique accounts with count, sorted by count descending
  const { keys: accounts, countMap: accountCount } = useMemo(
    () => getSortedCountMap(transactionsInSelectedYear, (t) => t.accountName ?? "不明"),
    [transactionsInSelectedYear],
  );

  // Filter and sort transactions using pure functions
  const filteredAndSortedTransactions = useMemo(() => {
    const filtered = filterTransactions(transactionsInSelectedYear, {
      searchText,
      categories: selectedCategories,
      subCategory: selectedSubCategory,
      types: selectedTypes,
      accounts: selectedAccounts,
      date: selectedDate,
    });
    return sortTransactions(filtered, sortColumn, sortDirection);
  }, [
    transactionsInSelectedYear,
    searchText,
    selectedCategories,
    selectedSubCategory,
    selectedTypes,
    selectedAccounts,
    selectedDate,
    sortColumn,
    sortDirection,
  ]);

  // KPI summary (excludes transfers and isExcludedFromCalculation)
  const kpi = useMemo(
    () => computeTransactionKpi(filteredAndSortedTransactions),
    [filteredAndSortedTransactions],
  );

  // Pagination
  const totalPages = Math.ceil(filteredAndSortedTransactions.length / pageSize);
  const displayedPage = Math.min(currentPage, Math.max(totalPages - 1, 0));
  const paginatedTransactions = filteredAndSortedTransactions.slice(
    displayedPage * pageSize,
    (displayedPage + 1) * pageSize,
  );

  const resetPage = () => {
    setCurrentPage(0);
  };

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(column as SortColumn);
      setSortDirection("desc");
    }
    resetPage();
  };

  const applyFilters = (changes: Partial<TransactionFilterState>) => {
    updateFilters(changes);
    resetPage();
  };

  const handleSearchChange = (value: string) => applyFilters({ searchText: value });
  const handleYearChange = (year: string) =>
    applyFilters({ year: year === availableYears[0] ? null : year });
  // A sub-category only makes sense inside the category it came with.
  const handleCategoriesChange = (categories: string[]) =>
    applyFilters({ categories, subCategory: null });
  const handleTypesChange = (types: string[]) => applyFilters({ types });
  const handleAccountsChange = (accounts: string[]) => applyFilters({ accounts });
  const handleRemoveCategory = (category: string) =>
    handleCategoriesChange(selectedCategories.filter((item) => item !== category));
  const handleRemoveSubCategory = () => applyFilters({ subCategory: null });
  const handleRemoveType = (type: string) =>
    applyFilters({ types: selectedTypes.filter((item) => item !== type) });
  const handleRemoveAccount = (account: string) =>
    applyFilters({ accounts: selectedAccounts.filter((item) => item !== account) });

  const handleClearFilters = (onDateChange?: (date: string | null) => void) => {
    applyFilters({ searchText: "", categories: [], subCategory: null, types: [], accounts: [] });
    onDateChange?.(null);
  };

  return {
    // State
    searchText,
    selectedCategories,
    selectedSubCategory,
    selectedTypes,
    selectedAccounts,
    selectedYear,
    currentPage: displayedPage,
    sortColumn,
    sortDirection,
    // Computed
    categories,
    categoryCount,
    accounts,
    accountCount,
    typeOptions: TYPE_OPTIONS,
    availableYears,
    filteredAndSortedTransactions,
    paginatedTransactions,
    kpi,
    totalPages,
    // Handlers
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
  };
}
