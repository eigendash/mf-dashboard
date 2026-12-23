import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { schema } from "../index";
import { GROUP_NONE_ID } from "../shared/group-filter";
import { closeTestDb, createTestDb, resetTestDb } from "../test-helpers";
import { getBudgetExpenses } from "./budget";

type Db = Awaited<ReturnType<typeof createTestDb>>;
let db: Db;
let inside: number;
let outside: number;

const GROUP_ID = "group_a";
const now = new Date().toISOString();

beforeAll(async () => {
  db = await createTestDb();
});

afterAll(() => {
  closeTestDb(db);
});

async function addAccount(name: string) {
  const account = await db
    .insert(schema.accounts)
    .values({ mfId: name, name, type: "bank", createdAt: now, updatedAt: now })
    .returning()
    .get();
  return account.id;
}

async function addTransaction(
  mfId: string,
  values: Partial<typeof schema.transactions.$inferInsert> = {},
) {
  await db
    .insert(schema.transactions)
    .values({
      mfId,
      date: "2025-02-10",
      accountId: inside,
      amount: 1000,
      type: "expense",
      category: "食費",
      createdAt: now,
      updatedAt: now,
      ...values,
    })
    .run();
}

beforeEach(async () => {
  await resetTestDb(db);
  inside = await addAccount("Bank A");
  outside = await addAccount("Bank B");
  for (const [id, accounts] of [
    [GROUP_NONE_ID, [inside, outside]],
    [GROUP_ID, [inside]],
  ] as const) {
    await db.insert(schema.groups).values({ id, name: id, createdAt: now, updatedAt: now }).run();
    for (const accountId of accounts) {
      await db
        .insert(schema.groupAccounts)
        .values({ groupId: id, accountId, createdAt: now, updatedAt: now })
        .run();
    }
  }
});

const total = (rows: { amount: number }[]) => rows.reduce((sum, row) => sum + row.amount, 0);

describe("getBudgetExpenses", () => {
  it("returns expenses only, without excluded rows or income", async () => {
    await addTransaction("expense");
    await addTransaction("excluded", { isExcludedFromCalculation: true });
    await addTransaction("income", { type: "income" });
    await addTransaction("manual", { accountId: null, amount: 200 });

    const rows = await getBudgetExpenses(GROUP_NONE_ID, db);

    expect(total(rows)).toBe(1200);
    expect(rows[0]).toMatchObject({
      month: "2025-02",
      category: "食費",
      accountName: "Bank A",
    });
    expect(rows.every((row) => row.id !== undefined)).toBe(true);
  });

  it("counts a transfer into the group that has no normal transaction", async () => {
    await addTransaction("transfer", {
      type: "transfer",
      isTransfer: true,
      isExcludedFromCalculation: true,
      accountId: outside,
      transferTargetAccountId: inside,
      category: null,
      amount: 5000,
    });

    const rows = await getBudgetExpenses(GROUP_ID, db);

    expect(total(rows)).toBe(5000);
    expect(rows[0].category).toBeNull();
  });

  it("does not count a mirrored transfer twice", async () => {
    await addTransaction("normal", { amount: 5000 });
    await addTransaction("transfer", {
      type: "transfer",
      isTransfer: true,
      isExcludedFromCalculation: true,
      accountId: outside,
      transferTargetAccountId: inside,
      category: null,
      amount: 5000,
    });

    expect(total(await getBudgetExpenses(GROUP_ID, db))).toBe(5000);
  });

  it("ignores transfers in the no-group selection", async () => {
    await addTransaction("transfer", {
      type: "transfer",
      isTransfer: true,
      isExcludedFromCalculation: true,
      accountId: outside,
      transferTargetAccountId: inside,
    });

    expect(await getBudgetExpenses(GROUP_NONE_ID, db)).toEqual([]);
  });
});
