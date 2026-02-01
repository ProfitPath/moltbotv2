/**
 * Model Configuration and Provider Registry
 *
 * Centralized configuration for all supported AI providers and models.
 */

import { isOllamaRunning, OLLAMA_MODELS, OLLAMA_API_URL } from "../providers/ollama.js";
import { MOONSHOT_MODELS, MOONSHOT_BASE_URL, KIMI_RECOMMENDED_TEMPERATURE } from "../providers/moonshot.js";

export interface ModelDefinitionConfig {
  id: string;
  name: string;
  contextWindow: number;
  input?: ("text" | "image")[];
  reasoning?: boolean;
  description?: string;
}

export interface ProviderConfig {
  baseURL: string;
  apiKey?: string;
  models: ModelDefinitionConfig[];
  defaultTemperature?: number;
  available?: boolean;
}

/**
 * Google Gemini models - OFFICIAL API NAMES (no preview date suffixes)
 */
export const GOOGLE_MODELS: ModelDefinitionConfig[] = [
  {
    id: "gemini-2.5-pro",
    name: "Gemini 2.5 Pro",
    contextWindow: 1_048_576,
    input: ["text", "image"],
    reasoning: true,
    description: "Stable, best reasoning",
  },
  {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    contextWindow: 1_048_576,
    input: ["text", "image"],
    reasoning: false,
    description: "Stable, fast/cheap",
  },
  {
    id: "gemini-2.5-flash-lite",
    name: "Gemini 2.5 Flash-Lite",
    contextWindow: 1_048_576,
    input: ["text", "image"],
    reasoning: false,
    description: "Cheapest option",
  },
  {
    id: "gemini-3-pro-preview",
    name: "Gemini 3 Pro Preview",
    contextWindow: 1_048_576,
    input: ["text", "image"],
    reasoning: true,
    description: "Newest, most intelligent",
  },
  {
    id: "gemini-3-flash-preview",
    name: "Gemini 3 Flash Preview",
    contextWindow: 1_048_576,
    input: ["text", "image"],
    reasoning: false,
    description: "Newest fast model",
  },
];

/**
 * Anthropic Claude models
 */
export const ANTHROPIC_MODELS: ModelDefinitionConfig[] = [
  {
    id: "claude-3-5-sonnet-20241022",
    name: "Claude 3.5 Sonnet",
    contextWindow: 200_000,
    input: ["text", "image"],
    reasoning: true,
    description: "Best balance of intelligence and speed",
  },
  {
    id: "claude-3-opus-20240229",
    name: "Claude 3 Opus",
    contextWindow: 200_000,
    input: ["text", "image"],
    reasoning: true,
    description: "Most capable for complex tasks",
  },
  {
    id: "claude-3-5-haiku-20241022",
    name: "Claude 3.5 Haiku",
    contextWindow: 200_000,
    input: ["text", "image"],
    reasoning: false,
    description: "Fastest and most compact",
  },
];

/**
 * OpenAI models
 */
export const OPENAI_MODELS: ModelDefinitionConfig[] = [
  {
    id: "gpt-4o",
    name: "GPT-4o",
    contextWindow: 128_000,
    input: ["text", "image"],
    reasoning: true,
    description: "Latest GPT-4 Omni model",
  },
  {
    id: "gpt-4-turbo",
    name: "GPT-4 Turbo",
    contextWindow: 128_000,
    input: ["text", "image"],
    reasoning: true,
    description: "GPT-4 Turbo with vision",
  },
  {
    id: "o1",
    name: "O1",
    contextWindow: 200_000,
    input: ["text"],
    reasoning: true,
    description: "Reasoning model",
  },
  {
    id: "o1-mini",
    name: "O1 Mini",
    contextWindow: 128_000,
    input: ["text"],
    reasoning: true,
    description: "Smaller reasoning model",
  },
];

/**
 * Convert Moonshot models to ModelDefinitionConfig format
 */
const MOONSHOT_MODEL_CONFIGS: ModelDefinitionConfig[] = MOONSHOT_MODELS.map((m) => ({
  id: m.id,
  name: m.name,
  contextWindow: m.contextWindow,
  input: m.input,
  reasoning: m.reasoning,
  description: m.description,
}));

/**
 * Convert Ollama models to ModelDefinitionConfig format
 */
const OLLAMA_MODEL_CONFIGS: ModelDefinitionConfig[] = OLLAMA_MODELS.map((m) => ({
  id: m.id,
  name: m.name,
  contextWindow: m.contextWindow,
  input: ["text"] as ("text" | "image")[],
  reasoning: false,
  description: m.description,
}));

/**
 * Build the providers registry
 */
export async function buildProvidersRegistry(authStore: {
  google?: string;
  anthropic?: string;
  openai?: string;
  moonshot?: string;
}): Promise<Record<string, ProviderConfig>> {
  const providers: Record<string, ProviderConfig> = {};

  // Google Gemini
  if (authStore.google || process.env.GOOGLE_API_KEY) {
    providers.google = {
      baseURL: "https://generativelanguage.googleapis.com/v1beta",
      apiKey: authStore.google || process.env.GOOGLE_API_KEY,
      models: GOOGLE_MODELS,
      defaultTemperature: 0.7,
      available: true,
    };
  }

  // Anthropic Claude
  if (authStore.anthropic || process.env.ANTHROPIC_API_KEY) {
    providers.anthropic = {
      baseURL: "https://api.anthropic.com/v1",
      apiKey: authStore.anthropic || process.env.ANTHROPIC_API_KEY,
      models: ANTHROPIC_MODELS,
      defaultTemperature: 0.7,
      available: true,
    };
  }

  // OpenAI
  if (authStore.openai || process.env.OPENAI_API_KEY) {
    providers.openai = {
      baseURL: "https://api.openai.com/v1",
      apiKey: authStore.openai || process.env.OPENAI_API_KEY,
      models: OPENAI_MODELS,
      defaultTemperature: 0.7,
      available: true,
    };
  }

  // Moonshot/Kimi
  if (authStore.moonshot || process.env.MOONSHOT_API_KEY) {
    providers.moonshot = {
      baseURL: MOONSHOT_BASE_URL,
      apiKey: authStore.moonshot || process.env.MOONSHOT_API_KEY,
      models: MOONSHOT_MODEL_CONFIGS,
      defaultTemperature: KIMI_RECOMMENDED_TEMPERATURE,
      available: true,
    };
  }

  // Ollama (local, no API key required)
  if (await isOllamaRunning()) {
    providers.ollama = {
      baseURL: OLLAMA_API_URL,
      apiKey: "ollama", // Placeholder, not actually used
      models: OLLAMA_MODEL_CONFIGS,
      defaultTemperature: 0.7,
      available: true,
    };
  }

  return providers;
}

/**
 * Get all models from all available providers
 */
export async function getAllAvailableModels(authStore: {
  google?: string;
  anthropic?: string;
  openai?: string;
  moonshot?: string;
}): Promise<Array<{ provider: string; model: ModelDefinitionConfig }>> {
  const providers = await buildProvidersRegistry(authStore);
  const result: Array<{ provider: string; model: ModelDefinitionConfig }> = [];

  for (const [providerName, config] of Object.entries(providers)) {
    for (const model of config.models) {
      result.push({ provider: providerName, model });
    }
  }

  return result;
}

/**
 * Get a specific provider configuration
 */
export async function getProviderConfig(
  provider: string,
  authStore: { google?: string; anthropic?: string; openai?: string; moonshot?: string }
): Promise<ProviderConfig | undefined> {
  const providers = await buildProvidersRegistry(authStore);
  return providers[provider.toLowerCase()];
}

/**
 * Check if a provider is available
 */
export async function isProviderAvailable(
  provider: string,
  authStore: { google?: string; anthropic?: string; openai?: string; moonshot?: string }
): Promise<boolean> {
  const config = await getProviderConfig(provider, authStore);
  return config?.available ?? false;
}

/**
 * Get model configuration
 */
export function getModelConfig(
  provider: string,
  modelId: string
): ModelDefinitionConfig | undefined {
  let models: ModelDefinitionConfig[];

  switch (provider.toLowerCase()) {
    case "google":
      models = GOOGLE_MODELS;
      break;
    case "anthropic":
      models = ANTHROPIC_MODELS;
      break;
    case "openai":
      models = OPENAI_MODELS;
      break;
    case "moonshot":
      models = MOONSHOT_MODEL_CONFIGS;
      break;
    case "ollama":
      models = OLLAMA_MODEL_CONFIGS;
      break;
    default:
      return undefined;
  }

  return models.find((m) => m.id === modelId || m.id.includes(modelId));
}
