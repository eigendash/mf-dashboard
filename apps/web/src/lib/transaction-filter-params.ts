export interface TransactionFilterState {
  searchText: string;
  categories: string[];
  /** null: no filter. "": transactions without a sub-category. */
  subCategory: string | null;
  types: string[];
  accounts: string[];
  /** null: the default year. */
  year: string | null;
}

const KEYS = ["q", "category", "sub", "type", "account", "year"] as const;

export function readTransactionFilters(params: URLSearchParams | null): TransactionFilterState {
  return {
    searchText: params?.get("q") ?? "",
    categories: params?.getAll("category") ?? [],
    subCategory: params?.get("sub") ?? null,
    types: params?.getAll("type") ?? [],
    accounts: params?.getAll("account") ?? [],
    year: params?.get("year") ?? null,
  };
}

/** Returns the query string with the filters replaced and every other parameter kept. */
export function writeTransactionFilters(
  current: URLSearchParams,
  filters: TransactionFilterState,
): string {
  const params = new URLSearchParams(current);
  KEYS.forEach((key) => params.delete(key));
  if (filters.searchText) params.set("q", filters.searchText);
  filters.categories.forEach((value) => params.append("category", value));
  if (filters.subCategory !== null) params.set("sub", filters.subCategory);
  filters.types.forEach((value) => params.append("type", value));
  filters.accounts.forEach((value) => params.append("account", value));
  if (filters.year) params.set("year", filters.year);
  return params.toString();
}
