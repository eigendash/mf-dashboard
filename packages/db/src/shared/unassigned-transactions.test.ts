import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { schema } from "../index";
import {
  getAvailableMonths,
  getMonthlySummaries,
  getMonthlySummaryByMonth,
} from "../queries/summary";
import { getTransactions, getTransactionsByMonth } from "../queries/transaction";
import { closeTestDb, createTestDb, resetTestDb } from "../test-helpers";
import { GROUP_NONE_ID } from "./group-filter";

type Db = Awaited<ReturnType<typeof createTestDb>>;
let db: Db;

const USER_GROUP_ID = "group_a";

beforeAll(async () => {
  db = await createTestDb();
});

afterAll(() => {
  closeTestDb(db);
});

beforeEach(async () => {
  await resetTestDb(db);
  const now = new Date().toISOString();
  const account = await db
    .insert(schema.accounts)
    .values({ mfId: "mf_a", name: "Bank A", type: "bank", createdAt: now, updatedAt: now })
    .returning()
    .get();
  for (const id of [GROUP_NONE_ID, USER_GROUP_ID]) {
    await db.insert(schema.groups).values({ id, name: id, createdAt: now, updatedAt: now }).run();
    await db
      .insert(schema.groupAccounts)
      .values({ groupId: id, accountId: account.id, createdAt: now, updatedAt: now })
      .run();
  }
  const rows = [
    { mfId: "tx_account", date: "2025-02-10", accountId: account.id, amount: 1000 },
    { mfId: "tx_manual", date: "2025-01-05", accountId: null, amount: 200 },
  ];
  for (const row of rows) {
    await db
      .insert(schema.transactions)
      .values({ ...row, type: "expense", category: "食費", createdAt: now, updatedAt: now })
      .run();
  }
});

describe("transactions without an account", () => {
  it("are part of the no-group selection", async () => {
    const summary = await getMonthlySummaryByMonth("2025-01", GROUP_NONE_ID, db);
    const months = await getAvailableMonths(GROUP_NONE_ID, db);
    const summaries = await getMonthlySummaries({ groupId: GROUP_NONE_ID }, db);
    const all = await getTransactions({ groupId: GROUP_NONE_ID }, db);
    const byMonth = await getTransactionsByMonth("2025-01", GROUP_NONE_ID, db);

    expect(summary?.totalExpense).toBe(200);
    expect(months.map(({ month }) => month)).toContain("2025-01");
    expect(summaries.reduce((sum, { totalExpense }) => sum + totalExpense, 0)).toBe(1200);
    expect(all.map(({ mfId }) => mfId)).toEqual(["tx_account", "tx_manual"]);
    expect(byMonth.map(({ mfId }) => mfId)).toEqual(["tx_manual"]);
  });

  it("are not part of a user-defined group", async () => {
    const summary = await getMonthlySummaryByMonth("2025-01", USER_GROUP_ID, db);
    const months = await getAvailableMonths(USER_GROUP_ID, db);
    const all = await getTransactions({ groupId: USER_GROUP_ID }, db);

    expect(summary?.totalExpense).toBe(0);
    expect(months.map(({ month }) => month)).not.toContain("2025-01");
    expect(all.map(({ mfId }) => mfId)).toEqual(["tx_account"]);
  });
});
