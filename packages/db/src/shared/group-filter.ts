import { eq, inArray, isNull, or } from "drizzle-orm";
import type { Db } from "../index";
import { schema } from "../index";

/** 「グループ選択なし」（全データ）のグループID */
export const GROUP_NONE_ID = "0";

/**
 * グループの取引を口座で絞り込む条件。
 * 口座を持たない取引（手入力など）は Money Forward と同じく「グループ選択なし」にのみ含める。
 */
export function buildGroupAccountCondition(accountIds: number[], groupId?: string) {
  const inGroup = inArray(schema.transactions.accountId, accountIds);
  return groupId === GROUP_NONE_ID ? or(inGroup, isNull(schema.transactions.accountId)) : inGroup;
}

/** 現在のグループID（isCurrent=true）を取得 */
export async function getDefaultGroupId(db: Db): Promise<string | null> {
  const currentGroup = await db
    .select({ id: schema.groups.id })
    .from(schema.groups)
    .where(eq(schema.groups.isCurrent, true))
    .get();
  return currentGroup?.id ?? null;
}

/** グループIDを解決（指定がなければデフォルトを使用） */
export async function resolveGroupId(db: Db, groupId?: string): Promise<string | null> {
  return groupId ?? (await getDefaultGroupId(db));
}

/** グループに属するアカウントIDリストを取得 */
export async function getAccountIdsForGroup(db: Db, groupId: string): Promise<number[]> {
  const groupAccounts = await db
    .select({ accountId: schema.groupAccounts.accountId })
    .from(schema.groupAccounts)
    .where(eq(schema.groupAccounts.groupId, groupId))
    .all();
  return groupAccounts.map((ga) => ga.accountId);
}
