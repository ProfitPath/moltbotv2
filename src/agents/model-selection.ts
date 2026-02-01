/**
 * FEATURE 10: Model Selection Normalization
 *
 * Allow users to use short/convenient model names that resolve to official API names.
 */

import { KIMI_MODEL_SHORTCUTS } from "../providers/moonshot.js";

/**
 * Google Gemini model normalization mappings
 */
const GEMINI_NORMALIZATIONS: Record<string, string> = {
  // Gemini 2.5 Pro aliases
  gemini: "gemini-2.5-pro",
  "gemini-pro": "gemini-2.5-pro",
  "gemini-2.5": "gemini-2.5-pro",
  "gemini-25": "gemini-2.5-pro",
  "gemini-25-pro": "gemini-2.5-pro",
  pro: "gemini-2.5-pro",

  // Gemini 2.5 Flash aliases
  "gemini-flash": "gemini-2.5-flash",
  flash: "gemini-2.5-flash",
  "gemini-25-flash": "gemini-2.5-flash",

  // Gemini 2.5 Flash-Lite aliases
  "gemini-lite": "gemini-2.5-flash-lite",
  "flash-lite": "gemini-2.5-flash-lite",
  lite: "gemini-2.5-flash-lite",
  "gemini-25-flash-lite": "gemini-2.5-flash-lite",

  // Gemini 3 Pro Preview aliases
  "gemini-3": "gemini-3-pro-preview",
  "gemini-3-pro": "gemini-3-pro-preview",
  "gemini3": "gemini-3-pro-preview",
  "g3": "gemini-3-pro-preview",

  // Gemini 3 Flash Preview aliases
  "gemini-3-flash": "gemini-3-flash-preview",
  "gemini3-flash": "gemini-3-flash-preview",
  "g3-flash": "gemini-3-flash-preview",
};

/**
 * Moonshot/Kimi model normalization mappings
 */
const MOONSHOT_NORMALIZATIONS: Record<string, string> = {
  // Kimi K2.5 aliases
  kimi: "kimi-k2.5",
  "k2.5": "kimi-k2.5",
  "kimi-k2": "kimi-k2.5",
  "kimi-latest": "kimi-k2.5",

  // Kimi K2 Turbo aliases
  "kimi-turbo": "kimi-k2-turbo-preview",
  "k2-turbo": "kimi-k2-turbo-preview",
  "kimi-fast": "kimi-k2-turbo-preview",

  // Kimi K2 Thinking aliases
  "kimi-thinking": "kimi-k2-thinking",
  "k2-thinking": "kimi-k2-thinking",
  "kimi-reason": "kimi-k2-thinking",

  // Kimi K2 Thinking Turbo aliases
  "kimi-thinking-turbo": "kimi-k2-thinking-turbo",
  "kimi-think-fast": "kimi-k2-thinking-turbo",

  // Moonshot V1 Auto aliases
  moonshot: "moonshot-v1-auto",
  "moonshot-auto": "moonshot-v1-auto",
  "ms-auto": "moonshot-v1-auto",

  // Moonshot V1 128K aliases
  "moonshot-128k": "moonshot-v1-128k",
  "ms-128k": "moonshot-v1-128k",
};

/**
 * Ollama model normalization mappings
 */
const OLLAMA_NORMALIZATIONS: Record<string, string> = {
  llama: "llama3.3",
  "llama3": "llama3.3",
  "llama-3": "llama3.3",
  qwen: "qwen2.5",
  "qwen2": "qwen2.5",
  "deepseek": "deepseek-coder",
  phi: "phi3",
};

/**
 * Anthropic model normalization mappings
 */
const ANTHROPIC_NORMALIZATIONS: Record<string, string> = {
  claude: "claude-3-5-sonnet-20241022",
  "claude-3.5": "claude-3-5-sonnet-20241022",
  sonnet: "claude-3-5-sonnet-20241022",
  opus: "claude-3-opus-20240229",
  haiku: "claude-3-5-haiku-20241022",
};

/**
 * OpenAI model normalization mappings
 */
const OPENAI_NORMALIZATIONS: Record<string, string> = {
  gpt: "gpt-4o",
  "gpt-4": "gpt-4o",
  "gpt4": "gpt-4o",
  "gpt-4o": "gpt-4o",
  "gpt4o": "gpt-4o",
  "gpt-4-turbo": "gpt-4-turbo",
  "o1": "o1",
  "o1-mini": "o1-mini",
  "o1-preview": "o1-preview",
};

/**
 * Normalize a model ID based on provider
 */
export function normalizeModelId(provider: string, model: string): string {
  const lower = model.toLowerCase().trim();
  const providerLower = provider.toLowerCase();

  switch (providerLower) {
    case "google":
      return GEMINI_NORMALIZATIONS[lower] || model;

    case "moonshot":
    case "kimi":
      return MOONSHOT_NORMALIZATIONS[lower] || model;

    case "ollama":
    case "local":
      return OLLAMA_NORMALIZATIONS[lower] || model;

    case "anthropic":
      return ANTHROPIC_NORMALIZATIONS[lower] || model;

    case "openai":
      return OPENAI_NORMALIZATIONS[lower] || model;

    default:
      return model;
  }
}

/**
 * Get all available normalizations for a provider
 */
export function getNormalizationsForProvider(
  provider: string
): Record<string, string> {
  const providerLower = provider.toLowerCase();

  switch (providerLower) {
    case "google":
      return { ...GEMINI_NORMALIZATIONS };
    case "moonshot":
    case "kimi":
      return { ...MOONSHOT_NORMALIZATIONS };
    case "ollama":
    case "local":
      return { ...OLLAMA_NORMALIZATIONS };
    case "anthropic":
      return { ...ANTHROPIC_NORMALIZATIONS };
    case "openai":
      return { ...OPENAI_NORMALIZATIONS };
    default:
      return {};
  }
}

/**
 * Parse a model string that may include provider prefix (e.g., "google/gemini-2.5-pro")
 */
export function parseModelString(modelString: string): {
  provider?: string;
  model: string;
} {
  if (modelString.includes("/")) {
    const [provider, ...rest] = modelString.split("/");
    return {
      provider,
      model: rest.join("/"),
    };
  }

  // Try to infer provider from model name
  const lower = modelString.toLowerCase();

  if (
    lower.includes("gemini") ||
    lower.startsWith("g3") ||
    GEMINI_NORMALIZATIONS[lower]
  ) {
    return { provider: "google", model: modelString };
  }

  if (
    lower.includes("kimi") ||
    lower.includes("moonshot") ||
    MOONSHOT_NORMALIZATIONS[lower]
  ) {
    return { provider: "moonshot", model: modelString };
  }

  if (lower.includes("claude") || ANTHROPIC_NORMALIZATIONS[lower]) {
    return { provider: "anthropic", model: modelString };
  }

  if (lower.includes("gpt") || lower.startsWith("o1") || OPENAI_NORMALIZATIONS[lower]) {
    return { provider: "openai", model: modelString };
  }

  if (
    lower.includes("llama") ||
    lower.includes("qwen") ||
    lower.includes("mistral") ||
    OLLAMA_NORMALIZATIONS[lower]
  ) {
    return { provider: "ollama", model: modelString };
  }

  return { model: modelString };
}

/**
 * Resolve a model string to fully qualified provider/model
 */
export function resolveModel(modelString: string): {
  provider: string;
  model: string;
} {
  const parsed = parseModelString(modelString);
  const provider = parsed.provider || "google"; // Default to Google
  const normalizedModel = normalizeModelId(provider, parsed.model);

  return {
    provider,
    model: normalizedModel,
  };
}

/**
 * Get the full model identifier string
 */
export function getFullModelId(provider: string, model: string): string {
  return `${provider}/${model}`;
}

/**
 * Model shortcuts that work across providers
 */
export const MODEL_SHORTCUTS: Record<
  string,
  { provider: string; model: string }
> = {
  // Google shortcuts
  gemini: { provider: "google", model: "gemini-2.5-pro" },
  flash: { provider: "google", model: "gemini-2.5-flash" },
  "gemini-3": { provider: "google", model: "gemini-3-pro-preview" },

  // Moonshot shortcuts
  kimi: { provider: "moonshot", model: "kimi-k2.5" },
  "kimi-turbo": { provider: "moonshot", model: "kimi-k2-turbo-preview" },
  "kimi-thinking": { provider: "moonshot", model: "kimi-k2-thinking" },
  moonshot: { provider: "moonshot", model: "moonshot-v1-auto" },

  // Anthropic shortcuts
  claude: { provider: "anthropic", model: "claude-3-5-sonnet-20241022" },
  sonnet: { provider: "anthropic", model: "claude-3-5-sonnet-20241022" },
  opus: { provider: "anthropic", model: "claude-3-opus-20240229" },
  haiku: { provider: "anthropic", model: "claude-3-5-haiku-20241022" },

  // OpenAI shortcuts
  gpt: { provider: "openai", model: "gpt-4o" },
  "gpt-4o": { provider: "openai", model: "gpt-4o" },
  o1: { provider: "openai", model: "o1" },

  // Ollama shortcuts
  llama: { provider: "ollama", model: "llama3.3" },
  qwen: { provider: "ollama", model: "qwen2.5" },
  local: { provider: "ollama", model: "llama3.3" },
};

/**
 * Resolve a shortcut to provider/model
 */
export function resolveShortcut(
  shortcut: string
): { provider: string; model: string } | null {
  return MODEL_SHORTCUTS[shortcut.toLowerCase()] || null;
}
