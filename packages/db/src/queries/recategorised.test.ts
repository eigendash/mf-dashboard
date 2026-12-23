import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@libsql/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getRecategorisedEntries } from "./recategorised";

let dir: string;
let path: string;

async function insertIncome(
  description: string,
  overrides: Partial<{ type: string; transfer: number; excluded: number; account: null }> = {},
) {
  const client = createClient({ url: pathToFileURL(path).href });
  await client.execute({
    sql: "INSERT INTO mf_transactions VALUES ('2025-02-01', 1000, ?, ?, ?, ?, ?, '収入', '給与', 'x')",
    args: [
      overrides.type ?? "income",
      overrides.transfer ?? 0,
      overrides.excluded ?? 0,
      description,
      overrides.account === null ? null : "Bank A",
    ],
  });
  client.close();
}

async function insertSpending(date: string, amount: number, counted = 1) {
  const client = createClient({ url: pathToFileURL(path).href });
  await client.execute({
    sql: "INSERT INTO spending VALUES (?, ?, 'Travel & trips', 'Trip A', 'Food', 'Shop A', 'Card A', ?)",
    args: [date, amount, counted],
  });
  client.close();
}

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), "recategorised-"));
  path = join(dir, "spending.db");
  vi.stubEnv("DEMO_MODE", "");
  vi.stubEnv("DB_PATH", "");
  vi.stubEnv("RECATEGORISED_DB_PATH", path);
  const client = createClient({ url: pathToFileURL(path).href });
  await client.executeMultiple(`
    CREATE TABLE spending (date text, amount integer, category text, trip text,
      trip_spend_type text, description text, account text, counted integer);
    CREATE TABLE mf_transactions (date text, amount integer, type text, is_transfer integer,
      is_excluded integer, description text, account text, category text, sub_category text,
      mf_id text);
  `);
  client.close();
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(dir, { recursive: true, force: true });
});

describe("getRecategorisedEntries", () => {
  it("returns null when the file is missing", async () => {
    vi.stubEnv("RECATEGORISED_DB_PATH", join(dir, "missing.db"));
    expect(await getRecategorisedEntries()).toBeNull();
  });

  it.each([
    ["DEMO_MODE", "true"],
    ["DB_PATH", "../../data/demo.db"],
  ])("never reads the file in demo mode (%s)", async (name, value) => {
    await insertSpending("2025-02-01", 500);
    vi.stubEnv(name, value);
    expect(await getRecategorisedEntries()).toBeNull();
  });

  it("returns counted spending from 2025 on, keeping negative offsets, newest first", async () => {
    await insertSpending("2024-12-31", 9000);
    await insertSpending("2025-01-01", 500);
    await insertSpending("2025-03-01", -200);
    await insertSpending("2025-02-01", 700, 0);

    expect(await getRecategorisedEntries()).toEqual([
      expect.objectContaining({ id: 1, date: "2025-03-01", amount: -200, type: "expense" }),
      expect.objectContaining({
        id: 2,
        date: "2025-01-01",
        amount: 500,
        category: "Travel & trips",
        accountName: "Card A",
        trip: "Trip A",
        tripSpendType: "Food",
      }),
    ]);
  });

  it("counts normal income and leaves out excluded and account-less rows", async () => {
    await insertIncome("Salary");
    await insertIncome("Excluded", { excluded: 1 });
    await insertIncome("Wallet import", { account: null });
    await insertIncome("Purchase", { type: "expense" });

    const entries = await getRecategorisedEntries();
    expect(entries?.map((entry) => entry.description)).toEqual(["Salary"]);
  });

  it("does not count currency conversions or ATM cash deposits as income", async () => {
    await insertIncome("円普通預金より振替");
    await insertIncome("外貨普通預金(ドル)より振替");
    await insertIncome("カード テストATM");
    await insertIncome("カード会社 返金");

    const entries = await getRecategorisedEntries();
    expect(entries?.map((entry) => entry.description)).toEqual(["カード会社 返金"]);
  });

  it("counts a mirrored transfer once, through its normal row", async () => {
    await insertIncome("Mirrored", { type: "transfer", transfer: 1, excluded: 1 });
    await insertIncome("Mirrored");

    expect(await getRecategorisedEntries()).toHaveLength(1);
  });

  it("does not count a transfer-only record", async () => {
    await insertIncome("Transfer only", { type: "transfer", transfer: 1, excluded: 1 });

    expect(await getRecategorisedEntries()).toEqual([]);
  });
});
