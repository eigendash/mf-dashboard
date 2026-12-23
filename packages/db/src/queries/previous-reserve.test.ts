import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { schema } from "../index";
import {
  closeTestDb,
  createTestDb,
  createTestGroup,
  resetTestDb,
  TEST_GROUP_ID,
} from "../test-helpers";
import { getPreviousReserve } from "./analytics";
import { getHoldingsWithLatestValues } from "./holding";

type Db = Awaited<ReturnType<typeof createTestDb>>;
let db: Db;
const stamp = { createdAt: "2025-04-15", updatedAt: "2025-04-15" };

beforeAll(async () => {
  db = await createTestDb();
});
afterAll(() => closeTestDb(db));
beforeEach(async () => {
  await resetTestDb(db);
  await createTestGroup(db);
});

async function addCard(name: string): Promise<number> {
  const account = await db
    .insert(schema.accounts)
    .values({ mfId: name, name, type: "card", ...stamp })
    .returning()
    .get();
  await db
    .insert(schema.groupAccounts)
    .values({ groupId: TEST_GROUP_ID, accountId: account.id, ...stamp })
    .run();
  const holding = await db
    .insert(schema.holdings)
    .values({
      accountId: account.id,
      name,
      type: "liability",
      liabilityCategory: "カード",
      ...stamp,
    })
    .returning()
    .get();
  return holding.id;
}

async function addSnapshot(date: string, balances: Record<number, number>): Promise<void> {
  const snapshot = await db
    .insert(schema.dailySnapshots)
    .values({ groupId: TEST_GROUP_ID, date, ...stamp })
    .returning()
    .get();
  for (const [holdingId, amount] of Object.entries(balances)) {
    await db
      .insert(schema.holdingValues)
      .values({ holdingId: Number(holdingId), snapshotId: snapshot.id, amount, ...stamp })
      .run();
  }
}

const history = (date: string) => [
  { date, totalAssets: 900, categories: { "預金・現金": 700, 投資信託: 200 } },
];

const read = async (date: string) =>
  getPreviousReserve(
    TEST_GROUP_ID,
    await getHoldingsWithLatestValues(TEST_GROUP_ID, db),
    history(date),
    "2025-04-15",
    db,
  );

describe("getPreviousReserve", () => {
  it.each(["2025-03-15", "2025-03-01"])("reads cash and card balances from %s", async (date) => {
    const card = await addCard("Card A");
    await addSnapshot(date, { [card]: 300 });
    await addSnapshot("2025-04-15", { [card]: 500 });
    expect(await read(date)).toEqual({
      liquidAssets: 700,
      liabilities: [{ category: "カード", amount: 300 }],
    });
  });

  it.each(["2025-03-16", "2025-02-28"])("ignores %s, outside the window", async (date) => {
    const card = await addCard("Card A");
    await addSnapshot(date, { [card]: 300 });
    await addSnapshot("2025-04-15", { [card]: 500 });
    expect(await read(date)).toBeNull();
  });

  it("gives no figure when a card was linked since", async () => {
    const first = await addCard("Card A");
    const second = await addCard("Card B");
    await addSnapshot("2025-03-15", { [first]: 300 });
    await addSnapshot("2025-04-15", { [first]: 300, [second]: 400 });
    expect(await read("2025-03-15")).toBeNull();
  });

  it("gives no figure without the asset history of that day", async () => {
    const card = await addCard("Card A");
    await addSnapshot("2025-03-15", { [card]: 300 });
    await addSnapshot("2025-04-15", { [card]: 500 });
    expect(await read("2025-03-10")).toBeNull();
  });
});
