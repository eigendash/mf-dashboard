import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export function getDataDir(): string {
  const cwdDataDir = join(process.cwd(), "data");
  if (existsSync(cwdDataDir)) return cwdDataDir;

  const rootDataDir = join(process.cwd(), "..", "..", "data");
  if (existsSync(rootDataDir)) return rootDataDir;

  return cwdDataDir;
}

export function getDbPath(): string {
  return process.env.DB_PATH || join(getDataDir(), "moneyforward.db");
}

export function getDbUrl(): string {
  return pathToFileURL(getDbPath()).href;
}
