/**
 * Model Authentication Management
 *
 * Handles API key storage, retrieval, and validation for all providers.
 */

import Conf from "conf";

/** Environment variable mapping for each provider */
const ENV_VAR_MAP: Record<string, string> = {
  google: "GOOGLE_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
  openai: "OPENAI_API_KEY",
  moonshot: "MOONSHOT_API_KEY",
  kimi: "MOONSHOT_API_KEY", // Alias for moonshot
  ollama: "", // No API key needed
};

/** Configuration store for API keys */
const authConfig = new Conf<Record<string, string>>({
  projectName: "clawdbot",
  configName: "auth",
  encryptionKey: "clawdbot-secure-key", // Basic encryption
});

/**
 * Resolve API key for a provider
 */
export function resolveApiKey(provider: string): {
  apiKey: string | undefined;
  source: string;
} {
  const providerLower = provider.toLowerCase();

  // Ollama doesn't need an API key
  if (providerLower === "ollama" || providerLower === "local") {
    return { apiKey: "ollama", source: "local (no auth required)" };
  }

  // Check stored config first
  const storedKey = authConfig.get(providerLower);
  if (storedKey) {
    return { apiKey: storedKey, source: "stored config" };
  }

  // Check environment variables
  const envVar = ENV_VAR_MAP[providerLower];
  if (envVar && process.env[envVar]) {
    return { apiKey: process.env[envVar], source: `env:${envVar}` };
  }

  // Handle aliases
  if (providerLower === "kimi") {
    const moonshotKey = authConfig.get("moonshot") || process.env.MOONSHOT_API_KEY;
    if (moonshotKey) {
      return { apiKey: moonshotKey, source: "moonshot alias" };
    }
  }

  return { apiKey: undefined, source: "not found" };
}

/**
 * Store API key for a provider
 */
export function storeApiKey(provider: string, apiKey: string): void {
  const providerLower = provider.toLowerCase();

  // Handle aliases
  const actualProvider = providerLower === "kimi" ? "moonshot" : providerLower;

  authConfig.set(actualProvider, apiKey);
}

/**
 * Delete API key for a provider
 */
export function deleteApiKey(provider: string): boolean {
  const providerLower = provider.toLowerCase();
  const actualProvider = providerLower === "kimi" ? "moonshot" : providerLower;

  if (authConfig.has(actualProvider)) {
    authConfig.delete(actualProvider);
    return true;
  }
  return false;
}

/**
 * List all stored providers
 */
export function listStoredProviders(): string[] {
  return Object.keys(authConfig.store);
}

/**
 * Check if a provider has authentication configured
 */
export function hasAuth(provider: string): boolean {
  const { apiKey } = resolveApiKey(provider);
  return apiKey !== undefined;
}

/**
 * Get auth store for building provider registry
 */
export function getAuthStore(): {
  google?: string;
  anthropic?: string;
  openai?: string;
  moonshot?: string;
} {
  return {
    google: resolveApiKey("google").apiKey,
    anthropic: resolveApiKey("anthropic").apiKey,
    openai: resolveApiKey("openai").apiKey,
    moonshot: resolveApiKey("moonshot").apiKey,
  };
}

/**
 * Validate API key format (basic validation)
 */
export function validateApiKeyFormat(provider: string, apiKey: string): {
  valid: boolean;
  message?: string;
} {
  if (!apiKey || apiKey.trim().length === 0) {
    return { valid: false, message: "API key cannot be empty" };
  }

  const providerLower = provider.toLowerCase();

  // Provider-specific validation
  switch (providerLower) {
    case "google":
      // Google API keys are typically 39 characters
      if (apiKey.length < 30) {
        return { valid: false, message: "Google API key seems too short" };
      }
      break;

    case "anthropic":
      // Anthropic keys start with sk-ant-
      if (!apiKey.startsWith("sk-ant-")) {
        return { valid: false, message: "Anthropic API key should start with 'sk-ant-'" };
      }
      break;

    case "openai":
      // OpenAI keys start with sk-
      if (!apiKey.startsWith("sk-")) {
        return { valid: false, message: "OpenAI API key should start with 'sk-'" };
      }
      break;

    case "moonshot":
    case "kimi":
      // Moonshot keys don't have a specific format we know
      if (apiKey.length < 20) {
        return { valid: false, message: "Moonshot API key seems too short" };
      }
      break;
  }

  return { valid: true };
}

/**
 * Get the environment variable name for a provider
 */
export function getEnvVarName(provider: string): string | undefined {
  return ENV_VAR_MAP[provider.toLowerCase()];
}

/**
 * Known providers list
 */
export const KNOWN_PROVIDERS = [
  "google",
  "anthropic",
  "openai",
  "moonshot",
  "ollama",
] as const;

export type KnownProvider = (typeof KNOWN_PROVIDERS)[number];

/**
 * Check if a provider is known
 */
export function isKnownProvider(provider: string): provider is KnownProvider {
  return KNOWN_PROVIDERS.includes(provider.toLowerCase() as KnownProvider);
}
