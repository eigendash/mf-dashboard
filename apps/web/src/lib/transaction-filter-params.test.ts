import { describe, expect, it } from "vitest";
import { readTransactionFilters, writeTransactionFilters } from "./transaction-filter-params";

describe("transaction filter parameters", () => {
  const filters = {
    searchText: "a&b",
    categories: ["食費", "住宅"],
    subCategory: "",
    types: ["expense"],
    accounts: ["Bank A"],
    year: "2025",
  };

  it("survives a round trip, including an empty sub-category", () => {
    const query = writeTransactionFilters(new URLSearchParams(), filters);
    expect(readTransactionFilters(new URLSearchParams(query))).toEqual(filters);
  });

  it("keeps other parameters and removes cleared filters", () => {
    const query = writeTransactionFilters(new URLSearchParams("tab=transactions&q=old"), {
      ...readTransactionFilters(null),
    });
    expect(query).toBe("tab=transactions");
  });
});
