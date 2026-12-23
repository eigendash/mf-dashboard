import { and, eq, sql } from "drizzle-orm";
import { getDb, type Db, schema } from "../index";
import { getAccountIdsForGroup, resolveGroupId } from "../shared/group-filter";
import { buildGroupTransactionCondition, getDeduplicatedTransferExpense } from "./summary";

export interface BudgetExpenseRow {
  /** Missing for transfers, which are summed by month. */
  id?: number;
  accountName?: string | null;
  /** YYYY-MM */
  month: string;
  date: string;
  category: string | null;
  subCategory: string | null;
  description: string | null;
  amount: number;
}

/**
 * Every expense that Cash Flow counts for the group, one row each, so that budget totals add up to
 * the monthly expense totals. Transfers count only through the shared mirror-aware deduplication.
 */
export async function getBudgetExpenses(
  groupIdParam?: string,
  db: Db = getDb(),
): Promise<BudgetExpenseRow[]> {
  const groupId = await resolveGroupId(db, groupIdParam);
  if (!groupId) return [];

  const accountIds = await getAccountIdsForGroup(db, groupId);
  if (accountIds.length === 0) return [];

  const expenses = await db
    .select({
      id: schema.transactions.id,
      accountName: schema.accounts.name,
      month: sql<string>`substr(${schema.transactions.date}, 1, 7)`,
      date: schema.transactions.date,
      category: schema.transactions.category,
      subCategory: schema.transactions.subCategory,
      description: schema.transactions.description,
      amount: schema.transactions.amount,
    })
    .from(schema.transactions)
    .leftJoin(schema.accounts, eq(schema.accounts.id, schema.transactions.accountId))
    .where(
      and(
        buildGroupTransactionCondition(accountIds, groupId),
        eq(schema.transactions.type, "expense"),
      ),
    )
    .all();

  // Transfers into the group that have no matching normal transaction carry no category.
  const transfers = await getDeduplicatedTransferExpense(db, accountIds);
  const transferRows = [...transfers].map(([month, amount]) => ({
    month,
    date: `${month}-01`,
    category: null,
    subCategory: null,
    description: null,
    amount,
  }));

  return [...expenses, ...transferRows];
}
