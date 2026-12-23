import { describe, expect, it } from "vitest";
import { findNewlyRecordedAssets } from "./asset-history-events";

const day = (date: string, categories: Record<string, number>) => ({
  date,
  categories,
  totalAssets: Object.values(categories).reduce((sum, value) => sum + value, 0),
});

describe("findNewlyRecordedAssets", () => {
  it("reports every category that arrives with a linked account", () => {
    expect(
      findNewlyRecordedAssets([
        day("2025-01-01", { cash: 1000, funds: 0 }),
        day("2025-01-02", { cash: 1000, funds: 400, stocks: 50 }),
        day("2025-01-03", { cash: 1000, funds: 500, stocks: 60 }),
      ]),
    ).toEqual([{ date: "2025-01-02", categories: ["funds", "stocks"], amount: 450 }]);
  });

  it("ignores a purchase paid from cash", () => {
    expect(
      findNewlyRecordedAssets([
        day("2025-01-01", { cash: 1000 }),
        day("2025-01-02", { cash: 600, funds: 400 }),
      ]),
    ).toEqual([]);
  });

  it("ignores a tiny new category and the first day", () => {
    expect(
      findNewlyRecordedAssets([
        day("2025-01-01", { cash: 1000 }),
        day("2025-01-02", { cash: 1000, points: 5 }),
      ]),
    ).toEqual([]);
    expect(findNewlyRecordedAssets([])).toEqual([]);
  });
});
