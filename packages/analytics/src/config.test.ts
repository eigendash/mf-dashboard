import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getModel, isLLMEnabled } from "./config.js";

const originalEnv = { ...process.env };

describe("isLLMEnabled", () => {
  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it.each(["AI_PROVIDER", "AI_MODEL", "AI_API_KEY"])("requires %s", (missingVariable) => {
    process.env.AI_PROVIDER = "openai";
    process.env.AI_MODEL = "test-model";
    process.env.AI_API_KEY = "test-api-key";
    delete process.env[missingVariable];

    expect(isLLMEnabled()).toBe(false);
  });

  it("is enabled when every variable is configured", () => {
    process.env.AI_PROVIDER = "openai";
    process.env.AI_MODEL = "test-model";
    process.env.AI_API_KEY = "test-api-key";

    expect(isLLMEnabled()).toBe(true);
  });
});

describe("getModel", () => {
  afterEach(() => {
    process.env = { ...originalEnv };
  });

  const configure = (baseUrl?: string) => {
    process.env.AI_PROVIDER = "openai";
    process.env.AI_MODEL = "test-model";
    process.env.AI_API_KEY = "test-api-key";
    if (baseUrl) process.env.AI_BASE_URL = baseUrl;
    else delete process.env.AI_BASE_URL;
  };

  it("uses the Responses API on the default OpenAI endpoint", () => {
    configure();

    expect(getModel().modelId).toBe("test-model");
    expect(getModel().provider).toBe("openai.responses");
  });

  it("uses Chat Completions when AI_BASE_URL points to a compatible server", () => {
    configure("http://gateway.example.test:4000/v1");

    expect(getModel().provider).toBe("openai.chat");
  });

  it("rejects an unknown provider", () => {
    configure();
    process.env.AI_PROVIDER = "unknown";

    expect(() => getModel()).toThrow("Unknown AI provider");
  });
});

describe("categorization model", () => {
  beforeEach(() => {
    process.env.AI_PROVIDER = "openai";
    process.env.AI_MODEL = "general-model";
    process.env.AI_API_KEY = "test-api-key";
    process.env.AI_BASE_URL = "http://gateway.example.test:4000/v1";
  });
  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("uses the general model when none is set", () => {
    expect(isLLMEnabled("categorization")).toBe(true);
    expect(getModel("categorization").modelId).toBe("general-model");
  });

  it("uses its own provider and leaves the general one alone", () => {
    process.env.CATEGORY_AI_PROVIDER = "anthropic";
    process.env.CATEGORY_AI_MODEL = "claude-haiku-5-5";
    process.env.CATEGORY_AI_API_KEY = "test-category-key";

    expect(isLLMEnabled("categorization")).toBe(true);
    expect(getModel("categorization").modelId).toBe("claude-haiku-5-5");
    expect(getModel("categorization").provider).toContain("anthropic");
    expect(getModel().modelId).toBe("general-model");
  });

  it("uses the Claude Code token for claude-code", () => {
    process.env.CATEGORY_AI_PROVIDER = "claude-code";
    process.env.CATEGORY_AI_MODEL = "claude-haiku-5-5";
    process.env.CATEGORY_AI_API_KEY = "unused";
    delete process.env.CLAUDE_CODE_OAUTH_TOKEN;
    expect(isLLMEnabled("categorization")).toBe(false);

    process.env.CLAUDE_CODE_OAUTH_TOKEN = "test-token";
    expect(isLLMEnabled("categorization")).toBe(true);
  });

  it("stays off, without falling back, until its key is set", () => {
    process.env.CATEGORY_AI_PROVIDER = "anthropic";
    process.env.CATEGORY_AI_MODEL = "claude-haiku-5-5";

    expect(isLLMEnabled("categorization")).toBe(false);
    expect(isLLMEnabled()).toBe(true);
  });
});
