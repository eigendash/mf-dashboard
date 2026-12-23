import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EXAMPLE_BUDGET, loadBudget, parseBudgetConfig, saveBudget } from "./budget-config";

let directory: string;
let path: string;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "budget-"));
  path = join(directory, "budgets.json");
});

afterEach(async () => {
  await rm(directory, { recursive: true, force: true });
});

const [first, ...rest] = EXAMPLE_BUDGET.lines;
const withFirst = (values: object) => ({ version: 1, lines: [{ ...first, ...values }, ...rest] });

describe("parseBudgetConfig", () => {
  it("accepts the example budget", () => {
    expect(parseBudgetConfig(EXAMPLE_BUDGET)).toEqual(EXAMPLE_BUDGET);
  });

  it.each([
    ["a negative limit", withFirst({ limit: -1 })],
    ["a fractional limit", withFirst({ limit: 1.5 })],
    ["an unknown mode", withFirst({ mode: "weekly" })],
    ["a duplicate id", withFirst({ id: rest[0].id })],
    ["a rule that matches everything", withFirst({ rules: [{}] })],
    ["two catch-all lines", withFirst({ catchAll: true })],
    ["no catch-all line", { version: 1, lines: [first] }],
    ["another version", { ...EXAMPLE_BUDGET, version: 2 }],
  ])("rejects %s", (_, value) => {
    expect(parseBudgetConfig(value)).toBeNull();
  });
});

describe("loading and saving", () => {
  it("uses the example until a file exists", async () => {
    expect(await loadBudget(path)).toEqual({ source: "example", config: EXAMPLE_BUDGET });
  });

  it("round-trips through the file and leaves no temporary file", async () => {
    await saveBudget(EXAMPLE_BUDGET, path);
    expect(await loadBudget(path)).toEqual({ source: "file", config: EXAMPLE_BUDGET });
    expect(await readdir(directory)).toEqual(["budgets.json"]);
  });

  it.each(["not json", '{"version":1}'])("reports %s as invalid", async (text) => {
    await writeFile(path, text);
    expect(await loadBudget(path)).toEqual({ source: "invalid", config: null });
  });
});
