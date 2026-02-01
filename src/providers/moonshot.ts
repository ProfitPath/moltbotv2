/**
 * FEATURE 9: Kimi/Moonshot AI Provider (FULL IMPLEMENTATION)
 *
 * Add Moonshot AI's Kimi models as an alternative provider.
 *
 * API Details:
 * - Base URL: https://api.moonshot.ai/v1
 * - OpenAI-compatible API
 * - Auth: Bearer token (API key from https://platform.moonshot.ai)
 * - Recommended temperature: 0.6 for Kimi K2 models
 */

export interface MoonshotModel {
  id: string;
  name: string;
  contextWindow: number;
  input: ("text" | "image")[];
  reasoning: boolean;
  description?: string;
}

/** Moonshot API base URL */
export const MOONSHOT_BASE_URL = "https://api.moonshot.ai/v1";

/** Recommended temperature for Kimi models */
export const KIMI_RECOMMENDED_TEMPERATURE = 0.6;

/** All available Moonshot/Kimi models */
export const MOONSHOT_MODELS: MoonshotModel[] = [
  // Kimi K2.5 - Latest
  {
    id: "kimi-k2.5",
    name: "Kimi K2.5",
    contextWindow: 256000,
    input: ["text", "image"],
    reasoning: true,
    description: "Latest multimodal model with vision capabilities",
  },
  // Kimi K2 variants
  {
    id: "kimi-k2-0905-preview",
    name: "Kimi K2 (Sep 2025)",
    contextWindow: 256000,
    input: ["text"],
    reasoning: false,
    description: "Improved coding capabilities",
  },
  {
    id: "kimi-k2-0711-preview",
    name: "Kimi K2 (Jul 2025)",
    contextWindow: 128000,
    input: ["text"],
    reasoning: false,
    description: "Original K2 model",
  },
  {
    id: "kimi-k2-turbo-preview",
    name: "Kimi K2 Turbo",
    contextWindow: 128000,
    input: ["text"],
    reasoning: false,
    description: "Fast and cost-effective",
  },
  // Kimi K2 Thinking models
  {
    id: "kimi-k2-thinking",
    name: "Kimi K2 Thinking",
    contextWindow: 256000,
    input: ["text"],
    reasoning: true,
    description: "Reasoning-focused model",
  },
  {
    id: "kimi-k2-thinking-turbo",
    name: "Kimi K2 Thinking Turbo",
    contextWindow: 256000,
    input: ["text"],
    reasoning: true,
    description: "Fast reasoning model",
  },
  // Moonshot V1 legacy models
  {
    id: "moonshot-v1-8k",
    name: "Moonshot V1 8K",
    contextWindow: 8000,
    input: ["text"],
    reasoning: false,
    description: "Legacy 8K context model",
  },
  {
    id: "moonshot-v1-32k",
    name: "Moonshot V1 32K",
    contextWindow: 32000,
    input: ["text"],
    reasoning: false,
    description: "Legacy 32K context model",
  },
  {
    id: "moonshot-v1-128k",
    name: "Moonshot V1 128K",
    contextWindow: 128000,
    input: ["text"],
    reasoning: false,
    description: "Legacy 128K context model",
  },
  {
    id: "moonshot-v1-auto",
    name: "Moonshot V1 Auto",
    contextWindow: 128000,
    input: ["text"],
    reasoning: false,
    description: "Auto-select context size",
  },
  // Vision models
  {
    id: "moonshot-v1-8k-vision-preview",
    name: "Moonshot Vision 8K",
    contextWindow: 8000,
    input: ["text", "image"],
    reasoning: false,
    description: "Vision model with 8K context",
  },
  {
    id: "moonshot-v1-32k-vision-preview",
    name: "Moonshot Vision 32K",
    contextWindow: 32000,
    input: ["text", "image"],
    reasoning: false,
    description: "Vision model with 32K context",
  },
  {
    id: "moonshot-v1-128k-vision-preview",
    name: "Moonshot Vision 128K",
    contextWindow: 128000,
    input: ["text", "image"],
    reasoning: false,
    description: "Vision model with 128K context",
  },
];

/**
 * Get Moonshot provider configuration
 */
export function getMoonshotProviderConfig(apiKey: string): {
  baseURL: string;
  apiKey: string;
  models: MoonshotModel[];
  defaultTemperature: number;
} {
  return {
    baseURL: MOONSHOT_BASE_URL,
    apiKey,
    models: MOONSHOT_MODELS,
    defaultTemperature: KIMI_RECOMMENDED_TEMPERATURE,
  };
}

/**
 * Check if a model identifier refers to a Moonshot/Kimi model
 */
export function isMoonshotModel(model: string): boolean {
  const lower = model.toLowerCase();
  return (
    lower.startsWith("moonshot/") ||
    lower.startsWith("kimi") ||
    lower.includes("moonshot") ||
    MOONSHOT_MODELS.some((m) => lower === m.id || lower.endsWith(`/${m.id}`))
  );
}

/**
 * Extract the actual model name from a Moonshot model identifier
 */
export function extractMoonshotModelName(model: string): string {
  if (model.includes("/")) {
    return model.split("/").pop() || model;
  }
  return model;
}

/**
 * Get model configuration by ID
 */
export function getMoonshotModelConfig(
  modelId: string
): MoonshotModel | undefined {
  const name = extractMoonshotModelName(modelId);
  return MOONSHOT_MODELS.find(
    (m) => m.id === name || m.id === modelId.toLowerCase()
  );
}

/**
 * Get context window size for a Moonshot model
 */
export function getMoonshotContextWindow(model: string): number {
  const config = getMoonshotModelConfig(model);
  return config?.contextWindow || 128000;
}

/**
 * Check if a model supports vision/images
 */
export function supportsVision(model: string): boolean {
  const config = getMoonshotModelConfig(model);
  return config?.input.includes("image") || false;
}

/**
 * Check if a model is a reasoning model
 */
export function isReasoningModel(model: string): boolean {
  const config = getMoonshotModelConfig(model);
  return config?.reasoning || false;
}

/**
 * Create request headers for Moonshot API
 */
export function createMoonshotHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
}

/**
 * Model shortcuts for convenient access
 */
export const KIMI_MODEL_SHORTCUTS: Record<
  string,
  { provider: string; model: string }
> = {
  kimi: { provider: "moonshot", model: "kimi-k2.5" },
  "kimi-turbo": { provider: "moonshot", model: "kimi-k2-turbo-preview" },
  "kimi-thinking": { provider: "moonshot", model: "kimi-k2-thinking" },
  moonshot: { provider: "moonshot", model: "moonshot-v1-auto" },
  "moonshot-vision": {
    provider: "moonshot",
    model: "moonshot-v1-128k-vision-preview",
  },
};

/**
 * Resolve a model shortcut to full provider/model
 */
export function resolveKimiShortcut(
  shortcut: string
): { provider: string; model: string } | null {
  return KIMI_MODEL_SHORTCUTS[shortcut.toLowerCase()] || null;
}
