/**
 * Unified Provider Interface
 *
 * Provides a unified interface for making API calls to any supported provider.
 */

import { resolveModel, MODEL_SHORTCUTS, getFullModelId } from "./model-selection.js";
import { resolveApiKey, getAuthStore } from "./model-auth.js";
import { buildProvidersRegistry, getModelConfig } from "./models-config.providers.js";
import { waitIfThrottled, trackTokenUsage } from "./gemini-tpm-tracker.js";
import { isGeminiModel, isKimiModel, getRecommendedTemperature, DEFAULT_MODEL, DEFAULT_PROVIDER } from "./defaults.js";

export interface Message {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  toolCalls?: ToolCall[];
  toolCallId?: string;
}

export interface ToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

export interface Tool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface CompletionOptions {
  model?: string;
  messages: Message[];
  tools?: Tool[];
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
}

export interface CompletionResult {
  content: string;
  toolCalls?: ToolCall[];
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
  provider: string;
}

/**
 * Create a completion using the unified provider interface
 */
export async function createCompletion(
  options: CompletionOptions
): Promise<CompletionResult> {
  const modelString = options.model || `${DEFAULT_PROVIDER}/${DEFAULT_MODEL}`;
  const { provider, model } = resolveModel(modelString);

  // Get API key
  const { apiKey, source } = resolveApiKey(provider);
  if (!apiKey) {
    throw new Error(
      `No API key found for provider "${provider}". ` +
        `Please run: clawdbot auth set ${provider} YOUR_API_KEY`
    );
  }

  // Handle TPM throttling for Gemini
  if (isGeminiModel(model)) {
    const estimatedTokens = estimateTokens(options.messages);
    await waitIfThrottled(model, estimatedTokens);
  }

  // Get recommended temperature
  const temperature =
    options.temperature ?? getRecommendedTemperature(`${provider}/${model}`);

  // Route to appropriate provider
  let result: CompletionResult;

  switch (provider) {
    case "google":
      result = await createGoogleCompletion(model, apiKey, options, temperature);
      break;
    case "anthropic":
      result = await createAnthropicCompletion(model, apiKey, options, temperature);
      break;
    case "openai":
      result = await createOpenAICompletion(model, apiKey, options, temperature);
      break;
    case "moonshot":
      result = await createOpenAICompatibleCompletion(
        "https://api.moonshot.ai/v1",
        model,
        apiKey,
        options,
        temperature
      );
      break;
    case "ollama":
      result = await createOpenAICompatibleCompletion(
        "http://localhost:11434/v1",
        model,
        "ollama",
        options,
        temperature
      );
      break;
    default:
      throw new Error(`Unknown provider: ${provider}`);
  }

  // Track token usage for Gemini
  if (isGeminiModel(model) && result.usage) {
    trackTokenUsage(model, result.usage.totalTokens);
  }

  return {
    ...result,
    model,
    provider,
  };
}

/**
 * Create completion using Google Gemini API
 */
async function createGoogleCompletion(
  model: string,
  apiKey: string,
  options: CompletionOptions,
  temperature: number
): Promise<CompletionResult> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  // Convert messages to Gemini format
  const contents = options.messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  // Add system instruction if present
  const systemMessage = options.messages.find((m) => m.role === "system");
  const systemInstruction = systemMessage
    ? { parts: [{ text: systemMessage.content }] }
    : options.systemPrompt
      ? { parts: [{ text: options.systemPrompt }] }
      : undefined;

  // Convert tools to Gemini format
  const tools = options.tools
    ? [
        {
          functionDeclarations: options.tools.map((t) => ({
            name: t.name,
            description: t.description,
            parameters: t.parameters,
          })),
        },
      ]
    : undefined;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents,
      systemInstruction,
      tools,
      generationConfig: {
        temperature,
        maxOutputTokens: options.maxTokens || 8192,
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Google API error: ${response.status} - ${error}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string; functionCall?: { name: string; args: unknown } }>;
      };
    }>;
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      totalTokenCount?: number;
    };
  };

  const candidate = data.candidates?.[0];
  const parts = candidate?.content?.parts || [];

  // Extract text content
  const textContent = parts
    .filter((p) => p.text)
    .map((p) => p.text)
    .join("");

  // Extract tool calls
  const toolCalls: ToolCall[] = parts
    .filter((p) => p.functionCall)
    .map((p, i) => ({
      id: `call_${Date.now()}_${i}`,
      type: "function" as const,
      function: {
        name: p.functionCall!.name,
        arguments: JSON.stringify(p.functionCall!.args),
      },
    }));

  return {
    content: textContent,
    toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
    usage: data.usageMetadata
      ? {
          promptTokens: data.usageMetadata.promptTokenCount || 0,
          completionTokens: data.usageMetadata.candidatesTokenCount || 0,
          totalTokens: data.usageMetadata.totalTokenCount || 0,
        }
      : undefined,
    model,
    provider: "google",
  };
}

/**
 * Create completion using Anthropic API
 */
async function createAnthropicCompletion(
  model: string,
  apiKey: string,
  options: CompletionOptions,
  temperature: number
): Promise<CompletionResult> {
  const url = "https://api.anthropic.com/v1/messages";

  // Extract system message
  const systemMessage = options.messages.find((m) => m.role === "system");
  const system = systemMessage?.content || options.systemPrompt;

  // Filter non-system messages
  const messages = options.messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

  // Convert tools to Anthropic format
  const tools = options.tools?.map((t) => ({
    name: t.name,
    description: t.description,
    input_schema: t.parameters,
  }));

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      system,
      messages,
      tools,
      max_tokens: options.maxTokens || 4096,
      temperature,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Anthropic API error: ${response.status} - ${error}`);
  }

  const data = (await response.json()) as {
    content?: Array<{ type: string; text?: string; id?: string; name?: string; input?: unknown }>;
    usage?: { input_tokens?: number; output_tokens?: number };
  };

  // Extract text content
  const textContent = data.content
    ?.filter((c) => c.type === "text")
    .map((c) => c.text)
    .join("") || "";

  // Extract tool calls
  const toolCalls: ToolCall[] = (data.content || [])
    .filter((c) => c.type === "tool_use")
    .map((c) => ({
      id: c.id || `call_${Date.now()}`,
      type: "function" as const,
      function: {
        name: c.name || "",
        arguments: JSON.stringify(c.input),
      },
    }));

  return {
    content: textContent,
    toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
    usage: data.usage
      ? {
          promptTokens: data.usage.input_tokens || 0,
          completionTokens: data.usage.output_tokens || 0,
          totalTokens: (data.usage.input_tokens || 0) + (data.usage.output_tokens || 0),
        }
      : undefined,
    model,
    provider: "anthropic",
  };
}

/**
 * Create completion using OpenAI API
 */
async function createOpenAICompletion(
  model: string,
  apiKey: string,
  options: CompletionOptions,
  temperature: number
): Promise<CompletionResult> {
  return createOpenAICompatibleCompletion(
    "https://api.openai.com/v1",
    model,
    apiKey,
    options,
    temperature
  );
}

/**
 * Create completion using OpenAI-compatible API (works for OpenAI, Moonshot, Ollama)
 */
async function createOpenAICompatibleCompletion(
  baseUrl: string,
  model: string,
  apiKey: string,
  options: CompletionOptions,
  temperature: number
): Promise<CompletionResult> {
  const url = `${baseUrl}/chat/completions`;

  // Build messages array
  const messages = options.messages.map((m) => ({
    role: m.role,
    content: m.content,
    tool_calls: m.toolCalls,
    tool_call_id: m.toolCallId,
  }));

  // Add system prompt if not already in messages
  if (options.systemPrompt && !options.messages.some((m) => m.role === "system")) {
    messages.unshift({ role: "system", content: options.systemPrompt, tool_calls: undefined, tool_call_id: undefined });
  }

  // Convert tools to OpenAI format
  const tools = options.tools?.map((t) => ({
    type: "function" as const,
    function: {
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    },
  }));

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      tools,
      temperature,
      max_tokens: options.maxTokens || 4096,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`API error (${baseUrl}): ${response.status} - ${error}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{
      message?: {
        content?: string;
        tool_calls?: Array<{
          id: string;
          type: string;
          function: { name: string; arguments: string };
        }>;
      };
    }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  };

  const choice = data.choices?.[0];
  const message = choice?.message;

  // Extract tool calls
  const toolCalls: ToolCall[] = (message?.tool_calls || []).map((tc) => ({
    id: tc.id,
    type: "function" as const,
    function: {
      name: tc.function.name,
      arguments: tc.function.arguments,
    },
  }));

  return {
    content: message?.content || "",
    toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
    usage: data.usage
      ? {
          promptTokens: data.usage.prompt_tokens || 0,
          completionTokens: data.usage.completion_tokens || 0,
          totalTokens: data.usage.total_tokens || 0,
        }
      : undefined,
    model,
    provider: baseUrl.includes("moonshot")
      ? "moonshot"
      : baseUrl.includes("localhost")
        ? "ollama"
        : "openai",
  };
}

/**
 * Estimate token count for messages (rough approximation)
 */
function estimateTokens(messages: Message[]): number {
  let charCount = 0;
  for (const msg of messages) {
    charCount += msg.content.length;
  }
  // Rough estimate: 4 characters per token
  return Math.ceil(charCount / 4);
}

/**
 * Get the current default model
 */
export function getDefaultModel(): { provider: string; model: string } {
  return { provider: DEFAULT_PROVIDER, model: DEFAULT_MODEL };
}

/**
 * List available models for the current configuration
 */
export async function listAvailableModels(): Promise<
  Array<{ provider: string; model: string; name: string; contextWindow: number }>
> {
  const authStore = getAuthStore();
  const providers = await buildProvidersRegistry(authStore);

  const models: Array<{
    provider: string;
    model: string;
    name: string;
    contextWindow: number;
  }> = [];

  for (const [providerName, config] of Object.entries(providers)) {
    for (const model of config.models) {
      models.push({
        provider: providerName,
        model: model.id,
        name: model.name,
        contextWindow: model.contextWindow,
      });
    }
  }

  return models;
}
