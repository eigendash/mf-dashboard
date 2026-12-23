import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { parseIsoDateKey } from "@mf-dashboard/date-utils";
import { getDbPath } from "@mf-dashboard/db/db-path";
import { z } from "zod";
import { writeJsonFile } from "./json-file";
import { MAX_SAVINGS_AMOUNT, type SavingsConfig } from "./savings";

const id = z.string().regex(/^[\w-]{1,64}$/);
const name = z.string().trim().min(1).max(80);
const yen = z.number().int().min(0).max(MAX_SAVINGS_AMOUNT);
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const percent = z.number().min(0).max(100);
const date = z.string().refine((value) => {
  try {
    parseIsoDateKey(value);
    return true;
  } catch {
    return false;
  }
});

const expectedItem = {
  id,
  name,
  day: z.number().int().min(1).max(31),
  amount: z.discriminatedUnion("type", [
    z.strictObject({ type: z.literal("fixed"), amount: yen }),
    z.strictObject({
      type: z.literal("units"),
      units: z.number().min(0).max(1000),
      rate: yen,
    }),
    z.strictObject({
      type: z.literal("workdays"),
      hours: z.number().min(0).max(24),
      rate: yen,
    }),
  ]),
  months: z.record(month, yen).optional(),
  from: month.optional(),
  until: month.optional(),
  match: z.string().trim().min(1).max(80).optional(),
};

const hasUniqueIds = (items: { id: string }[]) =>
  new Set(items.map((item) => item.id)).size === items.length;

const sections = {
  income: z
    .array(
      z.strictObject({
        ...expectedItem,
        taxAdded: percent.optional(),
        taxWithheld: percent.optional(),
      }),
    )
    .max(50)
    .refine(hasUniqueIds),
  bills: z
    .array(z.strictObject({ ...expectedItem, kind: z.enum(["bill", "card", "allowance"]) }))
    .max(100)
    .refine(hasUniqueIds),
  balance: z.strictObject({
    keep: yen.optional(),
    until: date.optional(),
    floor: yen.optional(),
  }),
  goals: z
    .array(
      z.strictObject({
        id,
        name,
        kind: z.enum(["savings", "purpose", "nisa-tsumitate", "nisa-growth"]),
        target: yen.optional(),
        date: date.optional(),
        monthly: yen.optional(),
        from: month.optional(),
        opening: yen.optional(),
        openingYear: z.number().int().min(2000).max(2999).optional(),
        paused: z.boolean().optional(),
        archived: z.boolean().optional(),
      }),
    )
    .max(100)
    .refine(hasUniqueIds),
  assignments: z.record(
    month,
    z.record(id, z.strictObject({ amount: yen, done: z.boolean().optional() })),
  ),
  withdrawals: z
    .array(
      z.strictObject({
        id,
        goalId: id,
        date,
        amount: yen,
        note: z.string().trim().max(200).optional(),
      }),
    )
    .max(5000)
    .refine(hasUniqueIds),
};

const configSchema = z
  .strictObject({ version: z.literal(1), revision: z.number().int().min(0), ...sections })
  .refine(({ goals, assignments, withdrawals }) => {
    const known = new Set(goals.map((goal) => goal.id));
    return (
      withdrawals.every(({ goalId }) => known.has(goalId)) &&
      Object.values(assignments).every((items) => Object.keys(items).every((key) => known.has(key)))
    );
  });

/** A change replaces whole sections. Assignments are replaced month by month. */
const changeSchema = z
  .strictObject({ revision: z.number().int().min(0), ...sections })
  .partial()
  .required({ revision: true });

export type SavingsChange = z.infer<typeof changeSchema>;

const EMPTY_SAVINGS: SavingsConfig = {
  version: 1,
  revision: 0,
  income: [],
  bills: [],
  balance: {},
  goals: [],
  assignments: {},
  withdrawals: [],
};

/** Shown in the demo only. */
const EXAMPLE_SAVINGS: SavingsConfig = {
  ...EMPTY_SAVINGS,
  goals: [
    { id: "emergency", name: "Emergency fund", kind: "savings", target: 1_000_000, monthly: 30000 },
    { id: "tsumitate", name: "NISA Tsumitate", kind: "nisa-tsumitate" },
    { id: "growth", name: "NISA Growth", kind: "nisa-growth", paused: true },
  ],
};

function parseSavingsConfig(value: unknown): SavingsConfig | null {
  return configSchema.safeParse(value).data ?? null;
}

export function parseSavingsChange(value: unknown): SavingsChange | null {
  return changeSchema.safeParse(value).data ?? null;
}

export function applySavingsChange(
  config: SavingsConfig,
  { revision: _revision, assignments, ...change }: SavingsChange,
): SavingsConfig | null {
  return parseSavingsConfig({
    ...config,
    ...change,
    assignments: { ...config.assignments, ...assignments },
    revision: config.revision + 1,
  });
}

function getSavingsPath(): string {
  return process.env.SAVINGS_PATH || join(dirname(getDbPath()), "savings.json");
}

export type LoadedSavings =
  | { source: "file" | "none"; config: SavingsConfig }
  | { source: "invalid"; config: null };

export async function loadSavings(path: string = getSavingsPath()): Promise<LoadedSavings> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    const config = process.env.DEMO_MODE === "true" ? EXAMPLE_SAVINGS : EMPTY_SAVINGS;
    return { source: "none", config };
  }

  try {
    const config = parseSavingsConfig(JSON.parse(text));
    if (config) return { source: "file", config };
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  return { source: "invalid", config: null };
}

export async function saveSavings(config: SavingsConfig, path: string = getSavingsPath()) {
  await writeJsonFile(path, config);
}
