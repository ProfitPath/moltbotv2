/**
 * Clawdbot Main Module
 *
 * Exports all public APIs for programmatic use.
 */

// Core agents
export {
  isExecAllowed,
  requireExecSourceAllowed,
  createExecContext,
  getAllowedTelegramUserId,
  type ExecSourceContext,
} from "./agents/exec-source-guard.js";

export {
  DEFAULT_PROVIDER,
  DEFAULT_MODEL,
  DEFAULT_CONTEXT_TOKENS,
  isGeminiModel,
  isKimiModel,
  getRecommendedTemperature,
  getDefaultModelId,
} from "./agents/defaults.js";

export {
  trackTokenUsage,
  shouldThrottle,
  waitIfThrottled,
  getCurrentUsage,
  getTPMLimit,
  getUsagePercentage,
} from "./agents/gemini-tpm-tracker.js";

export {
  resolveMaxToolCallsPerTurn,
  shouldEnforceToolLimit,
  getToolLimitMessage,
  ToolCallTracker,
  DEFAULT_GEMINI_MAX_TOOL_CALLS_PER_TURN,
} from "./config/agent-limits.js";

export {
  buildSystemPrompt,
  getSkillsReminder,
  getContactLookupRule,
  getModelBehaviorInstructions,
  refreshSkillsSnapshot,
  shouldProtectSection,
} from "./agents/system-prompt.js";

// Model management
export {
  normalizeModelId,
  parseModelString,
  resolveModel,
  resolveShortcut,
  getFullModelId,
  MODEL_SHORTCUTS,
} from "./agents/model-selection.js";

export {
  resolveApiKey,
  storeApiKey,
  deleteApiKey,
  hasAuth,
  getAuthStore,
  KNOWN_PROVIDERS,
} from "./agents/model-auth.js";

export {
  buildProvidersRegistry,
  getAllAvailableModels,
  getProviderConfig,
  isProviderAvailable,
  getModelConfig,
  GOOGLE_MODELS,
  ANTHROPIC_MODELS,
  OPENAI_MODELS,
  type ModelDefinitionConfig,
  type ProviderConfig,
} from "./agents/models-config.providers.js";

// Unified provider
export {
  createCompletion,
  getDefaultModel,
  listAvailableModels,
  type Message,
  type Tool,
  type ToolCall,
  type CompletionOptions,
  type CompletionResult,
} from "./agents/unified-provider.js";

// Bash/exec tools
export {
  executeCommand,
  executeInternalCommand,
  canExecuteCommand,
  createExecToolDefinition,
  handleExecToolCall,
  type ExecOptions,
  type ExecResult,
} from "./agents/bash-tools.exec.js";

// Provider implementations
export {
  isOllamaRunning,
  getAvailableOllamaModels,
  getOllamaProviderConfig,
  isOllamaModel,
  OLLAMA_MODELS,
  OLLAMA_BASE_URL,
} from "./providers/ollama.js";

export {
  getMoonshotProviderConfig,
  isMoonshotModel,
  getMoonshotModelConfig,
  supportsVision,
  isReasoningModel,
  resolveKimiShortcut,
  MOONSHOT_MODELS,
  MOONSHOT_BASE_URL,
  KIMI_RECOMMENDED_TEMPERATURE,
  KIMI_MODEL_SHORTCUTS,
} from "./providers/moonshot.js";
