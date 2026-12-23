import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@libsql/client";
import { getDataDir } from "../db-path";

/** Older rows are purchases kept only as context for later repayments. */
const FIRST_DATE = "2025-01-01";

/**
 * Income rows that only move the owner's own money: conversions between their yen and foreign
 * currency deposits, and cash paid in at an ATM (bank text "カード <ATM operator>").
 */
const OWN_MONEY_PATTERN = /普通預金.*振替|^カード\s/;

export interface RecategorisedEntry {
  id: number;
  date: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  /** Income only: the Money Forward sub-category */
  subCategory: string | null;
  description: string;
  accountName: string | null;
  trip: string | null;
  tripSpendType: string | null;
}

function getRecategorisedDbPath(): string | null {
  // The demo must never show personal data, even when the file exists on this machine.
  const isDemo =
    process.env.DEMO_MODE === "true" || basename(process.env.DB_PATH ?? "") === "demo.db";
  if (isDemo) return null;

  const path =
    process.env.RECATEGORISED_DB_PATH || join(getDataDir(), "recategorise", "spending.db");
  return existsSync(path) ? path : null;
}

/**
 * Expenses from the local recategorised database plus income from the Money Forward snapshot in
 * it, newest first. Returns null when the database is not available.
 *
 * Income follows the Cash Flow page: normal, non-excluded income rows that belong to an account.
 * The snapshot has no transfer target accounts, so the mirror keys in `shared/transfer.ts` cannot
 * be built from it. They are not needed here: transfers never count, which leaves the normal row
 * of a mirrored pair as the only one counted.
 */
export async function getRecategorisedEntries(): Promise<RecategorisedEntry[] | null> {
  const path = getRecategorisedDbPath();
  if (!path) return null;

  // Opened per call because rebuilding the database replaces the file.
  const client = createClient({ url: pathToFileURL(path).href });
  try {
    await client.execute("PRAGMA query_only = ON");
    const expenses = await client.execute({
      sql: `SELECT date, amount, 'expense' AS type, category, NULL AS subCategory, description,
              account AS accountName, trip, trip_spend_type AS tripSpendType
            FROM spending WHERE counted = 1 AND date >= ?`,
      args: [FIRST_DATE],
    });
    const income = await client.execute({
      sql: `SELECT date, amount, 'income' AS type, coalesce(category, '未分類') AS category,
              sub_category AS subCategory, description, account AS accountName,
              NULL AS trip, NULL AS tripSpendType
            FROM mf_transactions
            WHERE type = 'income' AND is_transfer = 0 AND is_excluded = 0
              AND account IS NOT NULL AND date >= ?`,
      args: [FIRST_DATE],
    });

    return [...expenses.rows, ...income.rows]
      .map((row) => ({ ...row }) as unknown as Omit<RecategorisedEntry, "id">)
      .filter((row) => row.type === "expense" || !OWN_MONEY_PATTERN.test(row.description ?? ""))
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((row, index) => ({ ...row, id: index + 1 }));
  } finally {
    client.close();
  }
}
