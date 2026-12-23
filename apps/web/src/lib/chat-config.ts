import { CHAT_MESSAGE_MAX_LENGTH } from "./chat-limits";

export const DEFAULT_CHAT_SUGGESTED_PROMPTS = [
  "Which spending categories increased compared to last month?",
  "Which expenses this month are larger than usual?",
  "Which expenses could be cut for the biggest savings?",
  "Which of my holdings have notable price moves or allocation?",
] as const;

export function normalizeChatSuggestedPrompts(prompts: readonly string[]): string[] {
  return prompts
    .map((prompt) => prompt.trim())
    .filter((prompt) => prompt.length > 0 && prompt.length <= CHAT_MESSAGE_MAX_LENGTH);
}

export function parseChatSuggestedPrompts(value?: string): string[] {
  const prompts = normalizeChatSuggestedPrompts(value?.split(",") ?? []);

  return prompts.length ? prompts : [...DEFAULT_CHAT_SUGGESTED_PROMPTS];
}
