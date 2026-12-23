import type { Transaction, SortColumn } from "../components/info/transaction-table/types";
import { displayLabel } from "./i18n-labels";

export function countBy<T>(items: T[], keyFn: (item: T) => string): Map<string, number> {
  const map = new Map<string, number>();
  for (const item of items) {
    const key = keyFn(item);
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return map;
}

export interface TransactionFilters {
  searchText: string;
  categories: string[];
  types: string[];
  accounts: string[];
  date: string | null;
  /** Sub-category to match; "" matches transactions without one. */
  subCategory?: string | null;
}

const labelCache = new Map<string, string>();

/** The stored text together with the text shown on screen, so either can be searched. */
function searchable(value: string): string {
  let text = labelCache.get(value);
  if (text === undefined) {
    text = `${value}\n${displayLabel(value)}`.toLowerCase();
    labelCache.set(value, text);
  }
  return text;
}

function matchesSearch(transaction: Transaction, searchText: string): boolean {
  const search = searchText.trim().toLowerCase();
  if (!search) return true;
  if (transaction.description?.toLowerCase().includes(search)) return true;
  const labels = [transaction.category ?? "振替", transaction.subCategory, transaction.accountName];
  if (labels.some((label) => label && searchable(label).includes(search))) return true;
  const digits = search.replace(/[¥,\s]/g, "");
  return /^\d+$/.test(digits) && String(Math.abs(transaction.amount)).startsWith(digits);
}

export function filterTransactionsByYear(
  transactions: Transaction[],
  year: string | null,
): Transaction[] {
  if (!year) return transactions;
  return transactions.filter((transaction) => transaction.date.startsWith(`${year}-`));
}

export function filterTransactions(
  transactions: Transaction[],
  filters: TransactionFilters,
): Transaction[] {
  return transactions.filter((t) => {
    if (!matchesSearch(t, filters.searchText)) return false;

    if (filters.subCategory != null && (t.subCategory ?? "") !== filters.subCategory) return false;

    const category = t.category ?? "振替";
    if (filters.categories.length > 0 && !filters.categories.includes(category)) {
      return false;
    }

    if (filters.types.length > 0 && !filters.types.includes(t.type)) {
      return false;
    }

    const account = t.accountName ?? "不明";
    if (filters.accounts.length > 0 && !filters.accounts.includes(account)) {
      return false;
    }

    if (filters.date && t.date !== filters.date) {
      return false;
    }

    return true;
  });
}

const SORT_FUNCTIONS: Record<SortColumn, (a: Transaction, b: Transaction) => number> = {
  date: (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  description: (a, b) => (a.description ?? "").localeCompare(b.description ?? ""),
  category: (a, b) => (a.category ?? "振替").localeCompare(b.category ?? "振替"),
  type: (a, b) => a.type.localeCompare(b.type),
  amount: (a, b) => {
    const signedA = a.type === "expense" ? -a.amount : a.amount;
    const signedB = b.type === "expense" ? -b.amount : b.amount;
    return signedA - signedB;
  },
  accountName: (a, b) => (a.accountName ?? "").localeCompare(b.accountName ?? ""),
};

export function sortTransactions(
  transactions: Transaction[],
  column: SortColumn,
  direction: "asc" | "desc",
): Transaction[] {
  const sorted = [...transactions].sort(SORT_FUNCTIONS[column]);
  return direction === "desc" ? sorted.reverse() : sorted;
}
