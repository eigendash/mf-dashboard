import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { z } from "zod";

const TIMEOUT_MS = 90_000;

const responseSchema = z.object({
  is_error: z.boolean(),
  structured_output: z.unknown().optional(),
});

interface ClaudeCodeRequest<T extends z.ZodType> {
  token: string;
  model: string;
  system: string;
  prompt: string;
  schema: T;
}

/**
 * Asks Claude through the Claude Code CLI, which signs in with the owner's own Claude plan (a token from
 * `claude setup-token`) instead of an API key. Web search is its only tool. It loads no settings or MCP servers and saves no session.
 */
export async function generateWithClaudeCode<T extends z.ZodType>({
  token,
  model,
  system,
  prompt,
  schema,
}: ClaudeCodeRequest<T>): Promise<z.infer<T>> {
  // Claude Code rejects a schema that names the JSON Schema draft Zod uses.
  const { $schema: _draft, ...jsonSchema } = z.toJSONSchema(schema);
  const args = [
    "-p",
    ...["--model", model],
    ...["--tools", "WebSearch"],
    ...["--allowedTools", "WebSearch"],
    ...["--setting-sources", ""],
    "--strict-mcp-config",
    "--no-session-persistence",
    ...["--system-prompt", system],
    ...["--output-format", "json"],
    ...["--json-schema", JSON.stringify(jsonSchema)],
  ];

  const stdout = await new Promise<string>((resolve, reject) => {
    const child = execFile(
      "claude",
      args,
      {
        cwd: tmpdir(),
        timeout: TIMEOUT_MS,
        maxBuffer: 4 * 1024 * 1024,
        // Only what it needs: the crawler's environment also holds other credentials.
        env: {
          PATH: process.env.PATH,
          HOME: process.env.HOME,
          CLAUDE_CODE_OAUTH_TOKEN: token,
          CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
          DISABLE_AUTOUPDATER: "1",
        } as unknown as NodeJS.ProcessEnv,
      },
      (error, output) => {
        // The original error repeats the whole command line, so it is not passed on.
        if (error) reject(new Error("Claude Code failed"));
        else resolve(output);
      },
    );
    // The prompt goes through stdin: arguments are visible in the process list.
    child.stdin?.on("error", () => {});
    child.stdin?.end(prompt);
  });

  const response = responseSchema.parse(JSON.parse(stdout));
  if (response.is_error || response.structured_output === undefined) {
    throw new Error("Claude Code returned no result");
  }
  return schema.parse(response.structured_output);
}
