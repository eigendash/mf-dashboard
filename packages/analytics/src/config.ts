import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";

type Provider = "openai" | "anthropic" | "google";

/** Categorisation can use its own model, so insights and chat can stay on another one. */
export type LLMPurpose = "default" | "categorization";

interface LLMSettings {
  provider: string | undefined;
  model: string | undefined;
  apiKey: string | undefined;
  baseURL: string | undefined;
}

export const CLAUDE_CODE_PROVIDER = "claude-code";

export function getSettings(purpose: LLMPurpose): LLMSettings {
  const { env } = process;
  // Never mixed with AI_*: an incomplete set must not send transactions to the other provider.
  if (purpose === "categorization" && (env.CATEGORY_AI_PROVIDER || env.CATEGORY_AI_MODEL)) {
    return {
      provider: env.CATEGORY_AI_PROVIDER,
      model: env.CATEGORY_AI_MODEL,
      apiKey:
        env.CATEGORY_AI_PROVIDER === CLAUDE_CODE_PROVIDER
          ? env.CLAUDE_CODE_OAUTH_TOKEN
          : env.CATEGORY_AI_API_KEY,
      baseURL: undefined,
    };
  }
  return {
    provider: env.AI_PROVIDER,
    model: env.AI_MODEL,
    apiKey: env.AI_API_KEY,
    baseURL: env.AI_BASE_URL || undefined,
  };
}

const providers: Record<Provider, (settings: LLMSettings) => ReturnType<typeof createOpenAI>> = {
  openai: ({ apiKey, baseURL }) => createOpenAI({ apiKey, baseURL }),
  anthropic: ({ apiKey }) =>
    createAnthropic({ apiKey }) as unknown as ReturnType<typeof createOpenAI>,
  google: ({ apiKey }) =>
    createGoogleGenerativeAI({ apiKey }) as unknown as ReturnType<typeof createOpenAI>,
};

export function isLLMEnabled(purpose: LLMPurpose = "default"): boolean {
  const { provider, model, apiKey } = getSettings(purpose);
  return !!(provider && model && apiKey);
}

export function getModel(purpose: LLMPurpose = "default") {
  const settings = getSettings(purpose);
  const provider = settings.provider as Provider;
  const { model } = settings;

  if (!provider || !model) {
    throw new Error("AI_PROVIDER and AI_MODEL must be set");
  }

  if (!providers[provider]) {
    throw new Error(`Unknown AI provider: ${provider}`);
  }

  const client = providers[provider](settings);

  // A custom endpoint (LiteLLM, llama.cpp, vLLM, ...) speaks Chat Completions, not the Responses API.
  if (provider === "openai" && settings.baseURL) {
    return client.chat(model);
  }

  return client(model);
}
