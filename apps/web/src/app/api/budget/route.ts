import { getJstTodayIsoDate } from "@mf-dashboard/date-utils";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { changeLimit } from "../../../lib/budget";
import { isBudgetLimit, isBudgetMode, loadBudget, saveBudget } from "../../../lib/budget-config";
import { isSameOriginRequest } from "../../../lib/request-security";

interface LimitChange {
  id?: unknown;
  limit?: unknown;
  mode?: unknown;
}

const failure = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Changes limits and modes. Labels and category rules are edited in the file itself. */
export async function PUT(request: Request) {
  if (process.env.VERCEL === "1") return failure("not available in demo", 403);
  if (!isSameOriginRequest(request)) return failure("invalid origin", 403);

  const contentType = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  if (contentType !== "application/json") return failure("application/json required", 415);

  const body = (await request.json().catch(() => null)) as {
    lines?: unknown;
    applyToPast?: unknown;
  } | null;
  const changes = body?.lines;
  if (!Array.isArray(changes) || changes.length === 0) return failure("invalid request", 400);

  const budget = await loadBudget();
  if (budget.source === "invalid") return failure("budgets.json is invalid", 409);

  const byId = new Map<string, { limit: number; mode: "monthly" | "yearly" }>();
  const known = new Set(budget.config.lines.map((line) => line.id));
  for (const change of changes as (LimitChange | null)[]) {
    if (
      typeof change?.id !== "string" ||
      !known.has(change.id) ||
      !isBudgetLimit(change.limit) ||
      !isBudgetMode(change.mode)
    ) {
      return failure("invalid request", 400);
    }
    byId.set(change.id, { limit: change.limit, mode: change.mode });
  }

  // Past months keep the limit they had, unless asked otherwise or there was only the example.
  const applyToPast = body?.applyToPast === true || budget.source === "example";
  const from = applyToPast ? null : getJstTodayIsoDate().slice(0, 7);

  await saveBudget({
    ...budget.config,
    lines: budget.config.lines.map((line) => {
      const change = byId.get(line.id);
      return change ? { ...changeLimit(line, change.limit, from), mode: change.mode } : line;
    }),
  });

  revalidatePath("/", "layout");
  return NextResponse.json({ saved: true });
}
