import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PUT } from "./route";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn<() => void>() }));

let directory: string;
let path: string;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "savings-route-"));
  path = join(directory, "savings.json");
  vi.stubEnv("SAVINGS_PATH", path);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(directory, { recursive: true, force: true });
});

const put = (body: unknown, headers: Record<string, string> = {}) =>
  PUT(
    new Request("http://web:8765/api/savings/", {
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

const saved = async () => JSON.parse(await readFile(path, "utf8"));
const goals = [{ id: "trip", name: "Trip", kind: "purpose" }];

describe("PUT /api/savings", () => {
  it("replaces only the sections it is given", async () => {
    expect((await put({ revision: 0, goals })).status).toBe(200);
    expect((await put({ revision: 1, balance: { floor: 5 } })).status).toBe(200);
    expect(await saved()).toMatchObject({ revision: 2, goals, balance: { floor: 5 }, income: [] });
    expect((await stat(path)).mode & 0o777).toBe(0o600);
  });

  it("keeps the assignments of other months", async () => {
    await put({ revision: 0, goals, assignments: { "2027-01": { trip: { amount: 1 } } } });
    await put({ revision: 1, assignments: { "2027-02": { trip: { amount: 2 } } } });
    expect((await saved()).assignments).toEqual({
      "2027-01": { trip: { amount: 1 } },
      "2027-02": { trip: { amount: 2 } },
    });
  });

  it("refuses a change made from an old page, also when both arrive at once", async () => {
    const results = await Promise.all([
      put({ revision: 0, goals }),
      put({ revision: 0, goals: [] }),
    ]);
    expect(results.map(({ status }) => status)).toEqual([200, 409]);
    expect((await saved()).goals).toEqual(goals);
  });

  it.each([
    ["no revision", { goals }],
    ["an unknown field", { revision: 0, other: 1 }],
    ["a negative amount", { revision: 0, balance: { floor: -1 } }],
    ["a date that does not exist", { revision: 0, balance: { until: "2027-02-30" } }],
    ["an unknown goal", { revision: 0, assignments: { "2027-01": { trip: { amount: 1 } } } }],
    ["two goals with one id", { revision: 0, goals: [...goals, ...goals] }],
  ])("rejects %s", async (_label, body) => {
    expect((await put(body)).status).toBe(400);
  });

  it("does not overwrite a file it cannot read", async () => {
    await writeFile(path, "{");
    expect((await put({ revision: 0, goals })).status).toBe(409);
    expect(await readFile(path, "utf8")).toBe("{");
  });

  it("rejects another origin, other content types and the hosted demo", async () => {
    expect((await put({}, { origin: "https://elsewhere.example" })).status).toBe(403);
    expect((await put({}, { "content-type": "text/plain" })).status).toBe(415);
    vi.stubEnv("VERCEL", "1");
    expect((await put({ revision: 0, goals })).status).toBe(403);
  });
});
