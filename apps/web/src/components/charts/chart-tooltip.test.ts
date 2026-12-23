import { describe, expect, it } from "vitest";
import { formatChartLabel } from "./chart-tooltip";

describe("formatChartLabel", () => {
  it.each([
    ["Jul 2026", "Jul 2026"],
    [2026, "2026"],
  ])("formats primitive label %j", (label, expected) => {
    expect(formatChartLabel(label)).toBe(expected);
  });

  it.each([null, undefined, { month: "Jul" }, ["Jul"]])(
    "does not expose object stringification for %j",
    (label) => {
      expect(formatChartLabel(label)).toBe("");
    },
  );
});
