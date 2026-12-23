import { describe, expect, it } from "vitest";
import { formatCashFlowPageTitle } from "./page-title";

describe("formatCashFlowPageTitle", () => {
  it("returns a page title that includes the month key", () => {
    expect(formatCashFlowPageTitle("2025-04")).toBe("Cash Flow - Apr 2025");
  });

  it("returns the base title for the fallback month param without parsing a month key", () => {
    expect(formatCashFlowPageTitle("_")).toBe("Cash Flow");
  });

  it("uses another page's base title", () => {
    expect(formatCashFlowPageTitle("2025-04", "True Cash Flow")).toBe("True Cash Flow - Apr 2025");
    expect(formatCashFlowPageTitle("_", "True Cash Flow")).toBe("True Cash Flow");
  });

  it("throws for invalid month keys other than the fallback", () => {
    expect(() => formatCashFlowPageTitle("invalid")).toThrow("Invalid year-month key: invalid");
  });
});
