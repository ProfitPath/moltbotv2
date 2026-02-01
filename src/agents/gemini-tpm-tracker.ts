/**
 * FEATURE 3: Gemini Token/Rate Limit Management
 *
 * Track TPM (tokens per minute) usage to avoid hitting rate limits.
 *
 * Google Gemini Rate Limits (free tier):
 * - Gemini 2.5 Pro: 2M TPM
 * - Gemini 2.5 Flash: 4M TPM
 */

interface TPMUsage {
  tokens: number;
  resetAt: number; // Unix timestamp in ms
}

/** In-memory TPM tracker per model */
const tpmTracker = new Map<string, TPMUsage>();

/** TPM limits by model (tokens per minute) */
const TPM_LIMITS: Record<string, number> = {
  // Gemini 2.5 models
  "gemini-2.5-pro": 2_000_000,
  "gemini-2.5-flash": 4_000_000,
  "gemini-2.5-flash-lite": 4_000_000,
  // Gemini 3 preview models
  "gemini-3-pro-preview": 2_000_000,
  "gemini-3-flash-preview": 4_000_000,
  // Legacy models
  "gemini-1.5-pro": 2_000_000,
  "gemini-1.5-flash": 4_000_000,
};

/** Default TPM limit for unknown models */
const DEFAULT_TPM_LIMIT = 2_000_000;

/** Threshold percentage at which to start throttling (80%) */
const THROTTLE_THRESHOLD = 0.8;

/**
 * Track token usage for a model
 */
export function trackTokenUsage(model: string, tokens: number): void {
  const normalizedModel = normalizeModelName(model);
  const now = Date.now();
  const existing = tpmTracker.get(normalizedModel);

  if (!existing || now >= existing.resetAt) {
    // Start new minute window
    tpmTracker.set(normalizedModel, {
      tokens,
      resetAt: now + 60_000,
    });
  } else {
    // Add to existing window
    existing.tokens += tokens;
  }
}

/**
 * Check if we should throttle before making an API call
 * @returns Number of milliseconds to wait, or 0 if no wait needed
 */
export function shouldThrottle(model: string, estimatedTokens: number): number {
  const normalizedModel = normalizeModelName(model);
  const limit = TPM_LIMITS[normalizedModel] || DEFAULT_TPM_LIMIT;
  const usage = tpmTracker.get(normalizedModel);

  if (!usage) return 0;

  const now = Date.now();

  // If we're past the reset time, no throttling needed
  if (now >= usage.resetAt) {
    return 0;
  }

  const projected = usage.tokens + estimatedTokens;
  if (projected > limit * THROTTLE_THRESHOLD) {
    // Wait until reset
    return Math.max(0, usage.resetAt - now);
  }

  return 0;
}

/**
 * Get current usage for a model
 */
export function getCurrentUsage(model: string): TPMUsage | undefined {
  const normalizedModel = normalizeModelName(model);
  const usage = tpmTracker.get(normalizedModel);

  if (!usage) return undefined;

  // Check if expired
  if (Date.now() >= usage.resetAt) {
    tpmTracker.delete(normalizedModel);
    return undefined;
  }

  return { ...usage };
}

/**
 * Get the TPM limit for a model
 */
export function getTPMLimit(model: string): number {
  const normalizedModel = normalizeModelName(model);
  return TPM_LIMITS[normalizedModel] || DEFAULT_TPM_LIMIT;
}

/**
 * Get usage percentage for a model
 */
export function getUsagePercentage(model: string): number {
  const usage = getCurrentUsage(model);
  if (!usage) return 0;

  const limit = getTPMLimit(model);
  return (usage.tokens / limit) * 100;
}

/**
 * Reset usage tracking for a model
 */
export function resetUsage(model: string): void {
  const normalizedModel = normalizeModelName(model);
  tpmTracker.delete(normalizedModel);
}

/**
 * Reset all usage tracking
 */
export function resetAllUsage(): void {
  tpmTracker.clear();
}

/**
 * Wait if throttling is needed
 */
export async function waitIfThrottled(
  model: string,
  estimatedTokens: number
): Promise<void> {
  const waitMs = shouldThrottle(model, estimatedTokens);
  if (waitMs > 0) {
    console.log(
      `[TPM] Rate limit approaching for ${model}, waiting ${Math.ceil(waitMs / 1000)}s...`
    );
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
}

/**
 * Normalize model name for consistent lookup
 */
function normalizeModelName(model: string): string {
  // Remove provider prefix if present
  const parts = model.split("/");
  const modelName = parts[parts.length - 1];
  return modelName.toLowerCase();
}

/**
 * Get all tracked models with their current usage
 */
export function getAllUsage(): Map<string, TPMUsage> {
  const result = new Map<string, TPMUsage>();
  const now = Date.now();

  for (const [model, usage] of tpmTracker.entries()) {
    if (now < usage.resetAt) {
      result.set(model, { ...usage });
    }
  }

  return result;
}
