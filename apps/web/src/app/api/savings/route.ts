import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isSameOriginRequest } from "../../../lib/request-security";
import {
  applySavingsChange,
  loadSavings,
  parseSavingsChange,
  saveSavings,
} from "../../../lib/savings-config";

const failure = (error: string, status: number) => NextResponse.json({ error }, { status });

/** One save at a time, so two requests cannot both pass the revision check. */
let queue: Promise<unknown> = Promise.resolve();

async function save(body: unknown) {
  const change = parseSavingsChange(body);
  if (!change) return failure("invalid request", 400);

  const savings = await loadSavings();
  if (savings.source === "invalid") return failure("savings.json is invalid", 409);
  if (savings.config.revision !== change.revision) return failure("changed elsewhere", 409);

  const next = applySavingsChange(savings.config, change);
  if (!next) return failure("invalid request", 400);

  await saveSavings(next);
  revalidatePath("/", "layout");
  return NextResponse.json({ revision: next.revision });
}

export async function PUT(request: Request) {
  if (process.env.VERCEL === "1") return failure("not available in demo", 403);
  if (!isSameOriginRequest(request)) return failure("invalid origin", 403);

  const contentType = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  if (contentType !== "application/json") return failure("application/json required", 415);

  const body: unknown = await request.json().catch(() => null);
  const result = queue.then(() => save(body));
  queue = result.catch(() => undefined);
  return result;
}
