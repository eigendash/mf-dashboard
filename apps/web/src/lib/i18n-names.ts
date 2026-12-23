/**
 * Best-effort English display for free-text Money Forward names (holdings, accounts, institutions).
 *
 * Unlike categories, these are not a closed vocabulary. We translate common finance terms and
 * well-known institution names, convert kanji branch numbers, and leave anything unknown untouched
 * (so a partly translated name still shows the original words). Display only: never use the output
 * as a lookup key.
 */

// Longest terms first within each group so "外貨普通預金" wins over "普通預金" and "預金".
const TERMS: ReadonlyArray<readonly [string, string]> = [
  // Institutions / brands
  ["住信SBIネット銀行", "SBI Sumishin Net Bank"],
  ["三井住友カード", "SMBC Card"],
  ["三井住友銀行", "SMBC Bank"],
  ["ゆうちょ銀行", "Japan Post Bank"],
  ["ソニー銀行", "Sony Bank"],
  ["楽天銀行", "Rakuten Bank"],
  ["楽天証券", "Rakuten Securities"],
  ["楽天カード", "Rakuten Card"],
  ["楽天ポイント", "Rakuten Points"],
  ["楽天・全米株式インデックス・ファンド", "Rakuten Total US Stock Index Fund"],
  ["セゾンカード", "Saison Card"],
  ["SBI証券", "SBI Securities"],
  ["SBIハイブリッド預金", "SBI Hybrid Deposit"],
  ["ソニーグループ", "Sony Group"],
  ["トヨタ自動車", "Toyota Motor"],
  ["任天堂", "Nintendo"],
  ["ビットコイン", "Bitcoin"],
  ["イーサリアム", "Ethereum"],

  // Deposits / banking
  ["外貨普通預金", "Foreign Currency Savings"],
  ["円普通預金", "JPY Savings"],
  ["普通預金", "Savings"],
  ["定期預金", "Time Deposit"],
  ["当座預金", "Checking"],
  ["通常貯金", "Regular Savings"],
  ["貯蓄預金", "Savings Deposit"],
  ["預り金", "Cash on Deposit"],
  ["外貨預金", "Foreign Currency Deposit"],
  ["外貨", "Foreign Currency"],
  ["預金", "Deposit"],
  ["貯金", "Savings"],
  ["貯蓄用", "Savings"],
  ["貯蓄", "Savings"],
  ["普通", "Savings"],
  ["当座", "Checking"],
  ["(ユーロ)", "(EUR)"],
  ["(米ドル)", "(USD)"],
  ["(豪ドル)", "(AUD)"],
  ["(英ポンド)", "(GBP)"],

  // Cards / points / balances
  ["永久不滅ポイント", "Eternal Points"],
  ["ご利用残高", "Outstanding Balance"],
  ["利用残高", "Outstanding Balance"],
  ["ポイント残高", "Points Balance"],
  ["ポイント", "Points"],
  ["マイル", "Miles"],
  ["残高", "Balance"],

  // Investments
  ["上場米国株", "Listed US Stocks"],
  ["オール・カントリー", "All Country"],
  ["オルカン", "Orukan"],
  ["全世界株式", "Global Equity"],
  ["米国株式", "US Equity"],
  ["先進国株式", "Developed Markets Equity"],
  ["新興国株式", "Emerging Markets Equity"],
  ["日本株式", "Japan Equity"],
  ["バランス", "Balanced"],
  ["8資産均等型", "8-Asset Equal Weight"],
  ["ヘッジ有", "hedged"],
  ["ヘッジ無", "unhedged"],
  ["株式", "Equity"],
  ["債券", "Bonds"],
  ["投資信託", "Mutual Fund"],
];

const KANJI_DIGITS: Record<string, number> = {
  〇: 0,
  零: 0,
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};

/** "一二三" -> 123, "百二十" -> 120. Returns null for anything it cannot read. */
export function parseKanjiNumber(text: string): number | null {
  if (/^[〇零一二三四五六七八九]+$/.test(text)) {
    return Number(Array.from(text, (ch) => KANJI_DIGITS[ch]).join(""));
  }
  const match =
    /^(?:([一二三四五六七八九])?百)?(?:([一二三四五六七八九])?十)?([一二三四五六七八九])?$/.exec(
      text,
    );
  if (!match || text === "") return null;
  const [, hundreds, tens, ones] = match;
  const hasHundred = text.includes("百");
  const hasTen = text.includes("十");
  return (
    (hasHundred ? (hundreds ? KANJI_DIGITS[hundreds]! : 1) * 100 : 0) +
    (hasTen ? (tens ? KANJI_DIGITS[tens]! : 1) * 10 : 0) +
    (ones ? KANJI_DIGITS[ones]! : 0)
  );
}

const JAPANESE = /[぀-ヿ一-鿿]/;

/** Translates known terms inside a free-text name. Returns the input unchanged if nothing matches. */
export function displayName(value: string): string;
export function displayName(value: string | null | undefined): string | null | undefined;
export function displayName(value: string | null | undefined): string | null | undefined {
  if (value == null || !JAPANESE.test(value)) return value;

  let out = value.replace(/([〇零一二三四五六七八九十百]+)店/g, (whole, digits: string) => {
    const n = parseKanjiNumber(digits);
    return n === null ? whole : ` Branch ${n} `;
  });
  for (const [from, to] of TERMS) {
    out = out.split(from).join(` ${to} `);
  }
  // Tidy the padding we added; keep brackets tight to the preceding word: "Card (NL)".
  out = out
    .replace(/\s+/g, " ")
    .replace(/\s+([)\]])/g, "$1")
    .replace(/([([])\s+/g, "$1")
    .trim();
  return out;
}
