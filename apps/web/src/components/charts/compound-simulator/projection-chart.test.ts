import { describe, expect, it } from "vitest";
import { formatProjectionLabel } from "./projection-chart";

const projections = [
  { year: 0 },
  { year: 1, isContributing: true },
  { year: 2, isWithdrawing: true },
  { year: 3, isContributing: true, isWithdrawing: true },
];

describe("formatProjectionLabel", () => {
  it.each([
    [0, undefined, "Year 0"],
    [1, 35, "Age 36 (year 1)"],
    [2, undefined, "Year 2 (withdrawing)"],
    [3, 35, "Age 38 (year 3 · contributing + withdrawing)"],
  ])("formats year %d with age %j", (label, currentAge, expected) => {
    expect(formatProjectionLabel(label, projections, currentAge)).toBe(expected);
  });

  it.each([null, undefined, Number.NaN, "2", { year: 2 }])(
    "returns an empty label for invalid input %j",
    (label) => {
      expect(formatProjectionLabel(label, projections, 35)).toBe("");
    },
  );
});
