import {
  createNormalTransactionMirrorKeys,
  createTransferMovementKey,
  hasNormalTransactionMirror,
} from "@mf-dashboard/db/shared/transfer";
import type { Movement } from "./savings";

export interface SavingsTransaction {
  id: number | string;
  accountId: number | null;
  accountName: string | null;
  transferTargetAccountId: number | null;
  date: string;
  amount: number;
  type: string;
  description: string | null;
  category: string | null;
  subCategory: string | null;
  isTransfer: boolean;
  isExcludedFromCalculation: boolean;
}

export interface SavingsAccount {
  id: number;
  categoryName: string;
}

const BANK = "銀行";
const CARD = "カード";
const INVESTMENTS = new Set(["証券", "年金", "投資信託"]);
/** Money Forward leaves card bills out of its totals under this category. They do leave the bank. */
const CARD_BILL_CATEGORY = "現金・カード";

/**
 * Money that entered or left the bank accounts. Moves between the owner's banks and to brokers are
 * neither income nor spending. Card purchases count when the card is paid.
 */
export function getBankMovements(
  transactions: readonly SavingsTransaction[],
  accounts: readonly SavingsAccount[],
): Movement[] {
  const categories = new Map(accounts.map(({ id, categoryName }) => [id, categoryName]));
  const isBank = (id: number | null) => id !== null && categories.get(id) === BANK;

  const normal = transactions.filter(
    (item) =>
      item.type !== "transfer" &&
      !item.isTransfer &&
      isBank(item.accountId) &&
      (!item.isExcludedFromCalculation ||
        (item.type === "expense" && item.category === CARD_BILL_CATEGORY)),
  );
  const movements = normal.map((item): Movement => ({
    id: String(item.id),
    date: item.date,
    amount: Math.abs(item.amount),
    direction: item.type === "income" ? "in" : "out",
    label: item.description ?? item.subCategory ?? item.category ?? "Bank entry",
    category: item.category,
    subCategory: item.subCategory,
    isCard: item.type === "expense" && item.isExcludedFromCalculation,
  }));

  const mirrors = createNormalTransactionMirrorKeys(normal);
  const seen = new Set<string>();
  for (const item of transactions) {
    if (item.type !== "transfer" && !item.isTransfer) continue;
    // Money Forward records the receiving account first and the paying account as its target.
    if (!isBank(item.transferTargetAccountId) || isBank(item.accountId)) continue;
    const destination = item.accountId === null ? undefined : categories.get(item.accountId);
    if (destination === undefined || INVESTMENTS.has(destination)) continue;
    const key = createTransferMovementKey(item);
    if (!key || seen.has(key) || hasNormalTransactionMirror(item, mirrors)) continue;
    seen.add(key);
    movements.push({
      id: String(item.id),
      date: item.date,
      amount: Math.abs(item.amount),
      direction: "out",
      label: item.description ?? item.accountName ?? "Transfer",
      category: item.category,
      subCategory: item.subCategory,
      isCard: destination === CARD,
    });
  }
  return movements.sort((a, b) => a.date.localeCompare(b.date));
}
