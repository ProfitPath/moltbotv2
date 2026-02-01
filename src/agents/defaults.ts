/**
 * FEATURE 2: Default Model - Google Gemini 2.5 Pro
 *
 * Use Google Gemini as the default model instead of Anthropic Claude.
 */

/** Default AI provider */
export const DEFAULT_PROVIDER = "google";

/** Default model to use */
export const DEFAULT_MODEL = "gemini-2.5-pro";

/** Default context window size (tokens) */
export const DEFAULT_CONTEXT_TOKENS = 200_000;

/** Maximum context tokens for Gemini models */
export const GEMINI_MAX_CONTEXT_TOKENS = 1_048_576;

/** Default temperature for most models */
export const DEFAULT_TEMPERATURE = 0.7;

/** Recommended temperature for Kimi/Moonshot models */
export const KIMI_RECOMMENDED_TEMPERATURE = 0.6;

/** Default max output tokens */
export const DEFAULT_MAX_OUTPUT_TOKENS = 8192;

/** Default timeout for API calls (ms) */
export const DEFAULT_API_TIMEOUT = 120_000;

/** Default retry count for API calls */
export const DEFAULT_RETRY_COUNT = 3;

/** Provider priorities for fallback (in order) */
export const DEFAULT_PROVIDER_PRIORITY = [
  "google",
  "moonshot",
  "anthropic",
  "openai",
  "ollama",
];

/** Default fallback models when primary fails */
export const DEFAULT_FALLBACK_MODELS = [
  "google/gemini-2.5-flash",
  "ollama/llama3.3",
];

/** Get the full default model identifier */
export function getDefaultModelId(): string {
  return `${DEFAULT_PROVIDER}/${DEFAULT_MODEL}`;
}

/** Check if a provider is the default */
export function isDefaultProvider(provider: string): boolean {
  return provider.toLowerCase() === DEFAULT_PROVIDER;
}

/** Check if a model is a Gemini model */
export function isGeminiModel(model?: string): boolean {
  if (!model) return false;
  const lower = model.toLowerCase();
  return lower.includes("gemini") || lower.startsWith("google/");
}

/** Check if a model is a Kimi/Moonshot model */
export function isKimiModel(model?: string): boolean {
  if (!model) return false;
  const lower = model.toLowerCase();
  return (
    lower.includes("kimi") ||
    lower.includes("moonshot") ||
    lower.startsWith("moonshot/")
  );
}

/** Get recommended temperature for a model */
export function getRecommendedTemperature(model: string): number {
  if (isKimiModel(model)) {
    return KIMI_RECOMMENDED_TEMPERATURE;
  }
  return DEFAULT_TEMPERATURE;
}
