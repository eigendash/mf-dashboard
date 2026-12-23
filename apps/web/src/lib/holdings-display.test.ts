import { describe, expect, it } from "vitest";
import { mergeHoldings, positionLabels } from "./holdings-display";

const holdings = [
  { name: "Fund A", amount: 1 },
  { name: "Fund B", amount: 2 },
  { name: "Fund A", amount: 3 },
];

describe("mergeHoldings", () => {
  it("combines holdings with the same key and keeps the order", () => {
    const merged = mergeHoldings(
      holdings,
      ({ name }) => name,
      (left, right) => ({ ...left, amount: left.amount + right.amount }),
    );
    expect(merged).toEqual([
      { name: "Fund A", amount: 4 },
      { name: "Fund B", amount: 2 },
    ]);
  });
});

describe("positionLabels", () => {
  it("numbers only repeated names", () => {
    expect(positionLabels(holdings)).toEqual(["1 of 2", null, "2 of 2"]);
  });
});
