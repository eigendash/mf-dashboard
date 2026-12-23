// Prints a compact Markdown digest of your finances (balances, latest expenses, monthly trend, ...) that you can
// paste into any LLM, e.g. a small local model that cannot write SQL reliably. Runs the recipes in docs/llm/QUERIES.md.
// Usage: node scripts/finance-digest.mjs [path/to/db]   (default: data/snapshot/moneyforward.db, see scripts/db-snapshot.sh)
import { DatabaseSync } from "node:sqlite";
import { loadQueries } from "./lib/llm-queries.mjs";

const dbPath = process.argv[2] ?? "data/snapshot/moneyforward.db";
const db = new DatabaseSync(dbPath, { readOnly: true });
const queries = new Map(loadQueries().map((q) => [q.title, q.sql]));

// [recipe title, heading shown in the digest]
const SECTIONS = [
  ["Latest dates in the database", "Data freshness"],
  ["Is the data fresh? Which accounts failed to sync?", "Account sync status"],
  ["Net worth now (latest snapshot of the all-accounts view)", "Net worth now (JPY)"],
  ["Balance per account (latest snapshot)", "Balance per account (JPY)"],
  ["Assets by category (latest snapshot)", "Assets by category (JPY)"],
  ["Liabilities (latest snapshot)", "Liabilities (JPY)"],
  ["This month: income, expenses, net", "This month (JPY)"],
  ["Spending by category, this month", "Spending by category this month (JPY)"],
  ["This month vs last month, by category", "Category change vs last month (JPY)"],
  ["Monthly trend, last 12 months", "Monthly trend (JPY)"],
  ["Latest expenses", "Latest 30 expenses (JPY)"],
  ["Biggest expenses in the last 30 days", "Biggest expenses, last 30 days (JPY)"],
  [
    "Likely subscriptions: the same description in 3 or more different months",
    "Likely subscriptions (JPY)",
  ],
];
const PLAIN = new Set([
  "n",
  "months",
  "pct",
  "unrealized_gain_pct",
  "transaction_rows",
  "restarts",
]);

const cell = (key, value) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") {
    return PLAIN.has(key) || !Number.isInteger(value)
      ? String(value)
      : value.toLocaleString("en-US");
  }
  return String(value).replace(/\|/g, "/").replace(/\s+/g, " ").slice(0, 60);
};

const out = [
  `# Finance digest`,
  "",
  `Generated ${new Date().toISOString().slice(0, 16)}Z from ${dbPath.split("/").pop()}. Amounts are JPY. Category values are Japanese (see CONTEXT.md).`,
  "",
];
for (const [title, heading] of SECTIONS) {
  const sql = queries.get(title);
  if (!sql) throw new Error(`Recipe not found: ${title}`);
  const rows = db.prepare(sql).all();
  out.push(`## ${heading}`, "");
  if (rows.length === 0) {
    out.push("(no rows)", "");
    continue;
  }
  const keys = Object.keys(rows[0]);
  out.push(`| ${keys.join(" | ")} |`, `| ${keys.map(() => "---").join(" | ")} |`);
  for (const row of rows) out.push(`| ${keys.map((k) => cell(k, row[k])).join(" | ")} |`);
  out.push("");
}
console.log(out.join("\n"));
