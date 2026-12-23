// Runs every ```sql block in docs/llm/QUERIES.md against a database (read-only) and reports row counts.
// Usage: node scripts/check-llm-queries.mjs [path/to/db]   (default: data/demo.db)
// Prints only names and row counts, never row contents, so it is safe to run against real data.
import { DatabaseSync } from "node:sqlite";
import { loadQueries } from "./lib/llm-queries.mjs";

const db = new DatabaseSync(process.argv[2] ?? "data/demo.db", { readOnly: true });

let failed = 0;
for (const { title, sql } of loadQueries()) {
  try {
    const rows = db.prepare(sql).all();
    console.log(`ok   ${String(rows.length).padStart(4)} rows  ${title}`);
  } catch (error) {
    failed += 1;
    console.log(`FAIL            ${title}: ${error.message}`);
  }
}
if (failed) process.exit(1);
