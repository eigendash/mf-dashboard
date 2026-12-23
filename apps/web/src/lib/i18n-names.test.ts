import { describe, expect, it } from "vitest";
import { displayName, parseKanjiNumber } from "./i18n-names";

describe("parseKanjiNumber", () => {
  it("reads positional and place-value kanji", () => {
    expect(parseKanjiNumber("一二三")).toBe(123);
    expect(parseKanjiNumber("百二十")).toBe(120);
    expect(parseKanjiNumber("十")).toBe(10);
    expect(parseKanjiNumber("三")).toBe(3);
    expect(parseKanjiNumber("犬")).toBeNull();
  });
});

describe("displayName", () => {
  it("translates deposit and balance terms", () => {
    expect(displayName("円普通預金")).toBe("JPY Savings");
    expect(displayName("預り金")).toBe("Cash on Deposit");
    expect(displayName("外貨普通預金(豪ドル)")).toBe("Foreign Currency Savings (AUD)");
    expect(displayName("カードA 利用残高")).toBe("カードA Outstanding Balance");
    expect(displayName("楽天ポイント")).toBe("Rakuten Points");
  });

  it("converts kanji branch numbers", () => {
    expect(displayName("一二三店 当座")).toBe("Branch 123 Checking");
  });

  it("translates the Japanese parts of mixed fund names and keeps the rest", () => {
    expect(displayName("Fund A 米国株式(Index)")).toBe("Fund A US Equity (Index)");
    expect(displayName("Fund B 全世界株式(オール・カントリー)")).toBe(
      "Fund B Global Equity (All Country)",
    );
    expect(displayName("日本株式 ヘッジ無")).toBe("Japan Equity unhedged");
  });

  it("leaves unknown or non-Japanese text untouched", () => {
    expect(displayName("Vanguard Total Market")).toBe("Vanguard Total Market");
    expect(displayName("謎の名前")).toBe("謎の名前");
    expect(displayName(null)).toBeNull();
  });
});
