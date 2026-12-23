import { readFileSync } from "node:fs";

/** Parses docs/llm/QUERIES.md into [{ title, sql }] (one per "### title" + ```sql block). */
export function loadQueries() {
  const md = readFileSync(new URL("../../docs/llm/QUERIES.md", import.meta.url), "utf8");
  const queries = [...md.matchAll(/^### (.+)\n+```sql\n([\s\S]*?)```/gm)].map(([, title, sql]) => ({
    title,
    sql,
  }));
  if (queries.length === 0) throw new Error("No ```sql recipes found in docs/llm/QUERIES.md");
  return queries;
}
