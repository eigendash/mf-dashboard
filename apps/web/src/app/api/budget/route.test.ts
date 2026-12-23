import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EXAMPLE_BUDGET } from "../../../lib/budget-config";
import { PUT } from "./route";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn<() => void>() }));

let directory: string;
let path: string;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "budget-route-"));
  path = join(directory, "budgets.json");
  vi.stubEnv("BUDGETS_PATH", path);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(directory, { recursive: true, force: true });
});

const put = (body: unknown, headers: Record<string, string> = {}) =>
  PUT(
    new Request("http://web:8765/api/budget/", {
      method: "PUT",
      headers: {
        origin: "https://dashboard.example",
        "x-forwarded-host": "dashboard.example",
        "x-forwarded-proto": "https",
        "content-type": "application/json",
        ...headers,
      },
      body: JSON.stringify(body),
    }),
  );

const change = { lines: [{ id: "travel", limit: 12345, mode: "monthly" }] };

describe("PUT /api/budget", () => {
  it("changes only the named limit and mode", async () => {
    expect((await put(change)).status).toBe(200);
    const saved = JSON.parse(await readFile(path, "utf8"));
    const travel = saved.lines.find((line: { id: string }) => line.id === "travel");
    expect(travel).toMatchObject({ limit: 12345, mode: "monthly", label: "Travel" });
    expect(saved.lines).toHaveLength(EXAMPLE_BUDGET.lines.length);
  });

  it("keeps the old limit for past months unless told otherwise", async () => {
    const travel = async () =>
      JSON.parse(await readFile(path, "utf8")).lines.find(
        (line: { id: string }) => line.id === "travel",
      );
    await put(change);
    const next = { lines: [{ id: "travel", limit: 20000, mode: "monthly" }] };
    await put(next);
    expect((await travel()).previousLimits).toMatchObject([{ limit: 12345 }]);
    await put({ ...next, applyToPast: true });
    expect((await travel()).previousLimits).toBeUndefined();
  });

  it("rejects another origin", async () => {
    expect((await put(change, { origin: "https://elsewhere.example" })).status).toBe(403);
  });

  it("requires JSON", async () => {
    expect((await put(change, { "content-type": "text/plain" })).status).toBe(415);
  });

  it.each([
    [{}],
    [{ lines: [] }],
    [{ lines: [null] }],
    [{ lines: [{ id: "unknown", limit: 1, mode: "monthly" }] }],
    [{ lines: [{ id: "travel", limit: -1, mode: "monthly" }] }],
    [{ lines: [{ id: "travel", limit: 1, mode: "daily" }] }],
  ])("rejects %j without writing", async (body) => {
    expect((await put(body)).status).toBe(400);
    await expect(readFile(path, "utf8")).rejects.toThrow("ENOENT");
  });

  it("does not overwrite a file it cannot read", async () => {
    await writeFile(path, "not json");
    expect((await put(change)).status).toBe(409);
    expect(await readFile(path, "utf8")).toBe("not json");
  });
});
