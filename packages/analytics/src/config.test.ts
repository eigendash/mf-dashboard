import { afterEach, describe, expect, it } from "vitest";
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
