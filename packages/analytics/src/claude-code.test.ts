import { execFile } from "node:child_process";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { generateWithClaudeCode } from "./claude-code.js";

vi.mock("node:child_process", () => ({ execFile: vi.fn<(...args: unknown[]) => unknown>() }));

const originalEnv = { ...process.env };
const end = vi.fn<(prompt: string) => void>();

function respond(error: Error | null, output: string) {
  vi.mocked(execFile).mockImplementation(((...args: unknown[]) => {
    const callback = args[3] as (error: Error | null, output: string) => void;
    queueMicrotask(() => callback(error, output));
    return { stdin: { on: () => {}, end } };
  }) as unknown as typeof execFile);
}

const ask = () =>
  generateWithClaudeCode({
    token: "test-token",
    model: "claude-haiku-5-5",
    system: "Classify",
    prompt: "Shop A",
    schema: z.object({ id: z.string() }),
  });

describe("generateWithClaudeCode", () => {
  beforeEach(() => {
    vi.mocked(execFile).mockReset();
    end.mockReset();
  });
  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns the structured output", async () => {
    respond(null, JSON.stringify({ is_error: false, structured_output: { id: "11" } }));
    await expect(ask()).resolves.toEqual({ id: "11" });
  });

  it("allows only web search, passes no other credentials, and the prompt only through stdin", async () => {
    process.env.REFRESH_TOKEN = "other-secret";
    respond(null, JSON.stringify({ is_error: false, structured_output: { id: "11" } }));
    await ask();

    const [, args, options] = vi.mocked(execFile).mock.calls[0] as unknown as [
      string,
      string[],
      { env: Record<string, string> },
    ];
    expect(args[args.indexOf("--tools") + 1]).toBe("WebSearch");
    expect(args[args.indexOf("--allowedTools") + 1]).toBe("WebSearch");
    expect(JSON.parse(args[args.indexOf("--json-schema") + 1] ?? "")).not.toHaveProperty("$schema");
    expect(args.join(" ")).not.toMatch(/Shop A|test-token/);
    expect(end).toHaveBeenCalledWith("Shop A");
    expect(options.env.CLAUDE_CODE_OAUTH_TOKEN).toBe("test-token");
    expect(options.env).not.toHaveProperty("REFRESH_TOKEN");
  });

  it.each([
    ["an error result", null, { is_error: true, result: "limit reached" }],
    ["no structured output", null, { is_error: false, result: "text" }],
    ["output of the wrong shape", null, { is_error: false, structured_output: { id: 11 } }],
    ["a failed process", new Error("Command failed: claude Shop A"), {}],
  ])("rejects %s without repeating the prompt", async (_name, error, output) => {
    respond(error, JSON.stringify(output));
    const failure: unknown = await ask().catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(Error);
    expect(String(failure)).not.toContain("Shop A");
  });
});
