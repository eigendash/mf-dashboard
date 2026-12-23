/**
 * Display-label mapping for Money Forward data values.
 *
 * Money Forward returns Japanese strings (category names, asset/liability types, account
 * kinds, etc.). These strings are used as lookup keys throughout the app, so they must stay
 * in Japanese in data and comparisons. Use `displayLabel()` ONLY when rendering them to the user.
 * Unknown values fall back to the original text.
 */

import { displayName } from "./i18n-names";
import { translateLabel } from "./labels";

const LABELS: Record<string, string> = {
  // Special / generated values
  その他: "Other",
  振替: "Transfer",
  不明: "Unknown",
  未分類: "Uncategorized",
  内容なし: "No description",

  // Large categories (expense / income)
  収入: "Income",
  支出: "Expense",
  食費: "Food",
  日用品: "Daily Necessities",
  "趣味・娯楽": "Hobbies & Entertainment",
  交際費: "Social Expenses",
  交通費: "Transportation",
  "衣服・美容": "Clothing & Beauty",
  "健康・医療": "Health & Medical",
  自動車: "Car",
  "教養・教育": "Education & Culture",
  特別な支出: "Special Expenses",
  "現金・カード": "Cash & Cards",
  "水道・光熱費": "Utilities",
  通信費: "Communication",
  住宅: "Housing",
  税金: "Taxes",
  "税・社会保障": "Taxes & Social Security",
  保険: "Insurance",
  大型出費: "Large Expenses",
  給与: "Salary",
  賞与: "Bonus",
  "事業・副業": "Business & Side Income",
  年金: "Pension",
  "配当・利息": "Dividends & Interest",
  立替金: "Advance Payments",
  その他収入: "Other Income",

  // Common subcategories
  食料品: "Groceries",
  外食: "Eating Out",
  カフェ: "Cafe",
  朝食: "Breakfast",
  昼食: "Lunch",
  夕食: "Dinner",
  その他食費: "Other Food",
  消耗品: "Supplies",
  ペット用品: "Pet Supplies",
  "家具・家電": "Furniture & Appliances",
  その他日用品: "Other Daily Necessities",
  アウトドア: "Outdoors",
  旅行: "Travel",
  "映画・音楽・ゲーム": "Movies, Music & Games",
  本: "Books",
  スポーツ: "Sports",
  "その他趣味・娯楽": "Other Hobbies & Entertainment",
  飲み会: "Drinking Parties",
  プレゼント: "Gifts",
  冠婚葬祭: "Ceremonial Occasions",
  その他交際費: "Other Social Expenses",
  電車: "Train",
  タクシー: "Taxi",
  バス: "Bus",
  飛行機: "Airplane",
  その他交通費: "Other Transportation",
  衣服: "Clothing",
  "美容院・理髪": "Hair Salon",
  化粧品: "Cosmetics",
  アクセサリー: "Accessories",
  クリーニング: "Dry Cleaning",
  "その他衣服・美容": "Other Clothing & Beauty",
  病院: "Hospital",
  薬: "Medicine",
  ガソリン: "Gasoline",
  駐車場: "Parking",
  自動車ローン: "Car Loan",
  道路料金: "Tolls",
  自動車保険: "Car Insurance",
  その他自動車: "Other Car",
  書籍: "Books",
  "新聞・雑誌": "Newspapers & Magazines",
  習い事: "Lessons",
  学費: "Tuition",
  "その他教養・教育": "Other Education & Culture",
  家具: "Furniture",
  家電: "Appliances",
  家賃: "Rent",
  住宅ローン: "Mortgage",
  "地代・家賃": "Rent",
  リフォーム: "Renovation",
  その他住宅: "Other Housing",
  水道: "Water",
  電気代: "Electricity",
  "ガス・灯油代": "Gas & Heating Oil",
  携帯電話: "Mobile Phone",
  インターネット: "Internet",
  放送視聴料: "Broadcast Fees",
  "その他水道・光熱費": "Other Utilities",
  その他通信費: "Other Communication",
  所得税: "Income Tax",
  住民税: "Resident Tax",
  年金保険料: "Pension Premiums",
  自動車税: "Vehicle Tax",
  "その他税・社会保障": "Other Taxes & Social Security",
  生命保険: "Life Insurance",
  医療保険: "Medical Insurance",
  その他保険: "Other Insurance",
  ATM引き出し: "ATM Withdrawal",
  カード引き落とし: "Card Payment",
  電子マネー: "Electronic Money",
  使途不明金: "Unaccounted Spending",

  // Balance sheet / totals
  総資産: "Total Assets",
  純資産: "Net Assets",
  資産: "Assets",
  負債: "Liabilities",
  "負債・純資産": "Liabilities & Net Assets",

  // Account / asset kinds
  銀行: "Bank",
  カード: "Card",
  証券: "Securities",
  手動: "Manual",
  "預金・現金・暗号資産": "Deposits, Cash & Crypto",
  "預金・現金": "Deposits & Cash",
  暗号資産: "Cryptocurrency",
  "電子マネー・プリペイド": "E-Money & Prepaid",
  "株式(現物)": "Stocks (Spot)",
  "株式(信用)": "Stocks (Margin)",
  投資信託: "Mutual Funds",
  債券: "Bonds",
  保険商品: "Insurance Products",
  ポイント: "Points",
  その他の資産: "Other Assets",
  不動産: "Real Estate",
  外貨預金: "Foreign Currency Deposits",
  "先物・オプション": "Futures & Options",
  "金・プラチナ": "Gold & Platinum",
  貴金属: "Precious Metals",

  // Liability categories
  クレジットカード利用残高: "Credit Card Balance",
  ローン: "Loans",
  奨学金: "Student Loan",
  その他の負債: "Other Liabilities",
  借入金: "Borrowings",
  グループ選択なし: "All accounts",
  "ポイント・割引": "Points & Discounts",
  その他入金: "Other Deposits",
  一時所得: "Temporary Income",
  自動連携: "Automatic",

  // Financial health score
  緊急予備資金: "Emergency Fund",
  貯蓄率: "Savings Rate",
  投資分散度: "Diversification",
  資産成長: "Asset Growth",
  支出安定性: "Spending Stability",
  投資: "Investments",
};

/** Returns an English display label for a Money Forward value, falling back to the original. */
export function displayLabel(value: string): string;
export function displayLabel(value: string | null | undefined): string | null | undefined;
export function displayLabel(value: string | null | undefined): string | null | undefined {
  if (value == null) return value;
  // lib/labels.ts (translateLabel) takes precedence; this map fills in the remaining values.
  const translated = translateLabel(value);
  if (translated !== value) return translated;
  return LABELS[value] ?? displayName(value);
}
