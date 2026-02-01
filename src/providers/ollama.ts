/**
 * FEATURE 8: Ollama Local Fallback Provider
 *
 * Allow local LLM fallback when cloud APIs fail or for offline use.
 *
 * Ollama API:
 * - Base URL: http://localhost:11434/v1
 * - OpenAI-compatible
 * - No API key required
 */

export interface OllamaModel {
  id: string;
  name: string;
  contextWindow: number;
  description?: string;
}

/** Default Ollama models to support */
export const OLLAMA_MODELS: OllamaModel[] = [
  {
    id: "llama3.3",
    name: "Llama 3.3 70B",
    contextWindow: 128000,
    description: "Meta's latest large language model",
  },
  {
    id: "qwen2.5",
    name: "Qwen 2.5",
    contextWindow: 128000,
    description: "Alibaba's Qwen 2.5 model",
  },
  {
    id: "mistral",
    name: "Mistral",
    contextWindow: 32000,
    description: "Mistral AI's base model",
  },
  {
    id: "codellama",
    name: "Code Llama",
    contextWindow: 16000,
    description: "Meta's code-focused model",
  },
  {
    id: "deepseek-coder",
    name: "DeepSeek Coder",
    contextWindow: 16000,
    description: "DeepSeek's coding model",
  },
  {
    id: "phi3",
    name: "Phi-3",
    contextWindow: 128000,
    description: "Microsoft's small but capable model",
  },
];

/** Ollama base URL */
export const OLLAMA_BASE_URL = "http://localhost:11434";
export const OLLAMA_API_URL = `${OLLAMA_BASE_URL}/v1`;

/**
 * Check if Ollama is running locally
 */
export async function isOllamaRunning(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);

    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Get list of models available in local Ollama installation
 */
export async function getAvailableOllamaModels(): Promise<string[]> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      return [];
    }

    const data = (await res.json()) as { models?: Array<{ name: string }> };
    return data.models?.map((m) => m.name) || [];
  } catch {
    return [];
  }
}

/**
 * Get Ollama provider configuration if available
 */
export async function getOllamaProviderConfig(): Promise<{
  baseURL: string;
  apiKey: string;
  models: OllamaModel[];
  available: boolean;
} | null> {
  const available = await isOllamaRunning();

  if (!available) {
    return null;
  }

  // Get actually installed models
  const installedModels = await getAvailableOllamaModels();

  // Filter our model list to only include installed ones, or use all if can't detect
  const models =
    installedModels.length > 0
      ? OLLAMA_MODELS.filter((m) =>
          installedModels.some(
            (installed) =>
              installed.startsWith(m.id) || installed.includes(m.id)
          )
        )
      : OLLAMA_MODELS;

  return {
    baseURL: OLLAMA_API_URL,
    apiKey: "ollama", // Placeholder, not actually used
    models,
    available: true,
  };
}

/**
 * Create Ollama chat completion request options
 */
export function createOllamaRequestOptions(model: string): {
  baseURL: string;
  headers: Record<string, string>;
} {
  return {
    baseURL: OLLAMA_API_URL,
    headers: {
      "Content-Type": "application/json",
    },
  };
}

/**
 * Check if a model identifier refers to an Ollama model
 */
export function isOllamaModel(model: string): boolean {
  const lower = model.toLowerCase();
  return (
    lower.startsWith("ollama/") ||
    lower.startsWith("local/") ||
    OLLAMA_MODELS.some((m) => lower === m.id || lower.endsWith(`/${m.id}`))
  );
}

/**
 * Extract the actual model name from an Ollama model identifier
 */
export function extractOllamaModelName(model: string): string {
  // Remove provider prefix
  if (model.includes("/")) {
    return model.split("/").pop() || model;
  }
  return model;
}

/**
 * Get context window size for an Ollama model
 */
export function getOllamaContextWindow(model: string): number {
  const modelName = extractOllamaModelName(model);
  const modelConfig = OLLAMA_MODELS.find(
    (m) => m.id === modelName || modelName.startsWith(m.id)
  );
  return modelConfig?.contextWindow || 8000;
}
