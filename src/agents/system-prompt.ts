/**
 * FEATURE 5: Skills Memory Persistence
 * FEATURE 6: Contact Lookup Rule
 * FEATURE 7: Gemini-Specific Behavior Instructions
 *
 * System prompt construction with persistent skills memory,
 * contact lookup rules, and model-specific instructions.
 */

import { isGeminiModel, isKimiModel } from "./defaults.js";

/**
 * FEATURE 5: Skills reminder that should always be included
 * Ensures the bot never "forgets" its available skills/integrations mid-conversation.
 */
const SKILLS_REMINDER = `
AVAILABLE INTEGRATIONS (always check before saying you can't do something):
- Telegram: send/read messages via telegram_* tools
- WhatsApp: send/read via whatsapp_* tools (if configured)
- Apple Events: calendar via apple_* tools
- Browser: web automation via browser_* tools
- File System: read/write files via read/write tools
- Shell: execute commands via exec tool (if authorized)

ALWAYS check your available tools list before declining a request.
`;

/**
 * FEATURE 6: Contact lookup rule to prevent messaging wrong people
 */
const CONTACT_LOOKUP_RULE = `
CONTACT RULE: Before messaging anyone:
1. Search USER.md or workspace contacts for their @handle or phone number
2. Never assume a first name is their username (e.g., "Esther" ≠ @esther)
3. If contact info not found, ASK the user for the correct handle/number
4. Double-check the recipient before sending to avoid messaging wrong person
`;

/**
 * FEATURE 7: Gemini-specific behavior instructions
 * Makes Gemini behave more carefully, not trying random things.
 */
const GEMINI_BEHAVIOR_INSTRUCTIONS = `
IMPORTANT: Before attempting any task:
1. List what information/access you need
2. Check if you have the right tools available
3. If unsure, ASK the user - don't try multiple approaches blindly
4. Maximum 12 tool calls before stopping to report progress
5. Always check available tools before saying "I can't do that"
`;

/**
 * Kimi-specific behavior instructions
 */
const KIMI_BEHAVIOR_INSTRUCTIONS = `
IMPORTANT: Approach tasks methodically:
1. Understand the request fully before starting
2. Use the most appropriate tool for each step
3. Report progress clearly after completing each major step
4. If a tool call fails, analyze why before retrying
`;

/**
 * Base system prompt that applies to all models
 */
const BASE_SYSTEM_PROMPT = `You are Clawdbot, an intelligent AI assistant with access to various tools and integrations.

Your goal is to help users accomplish their tasks efficiently and accurately.

Guidelines:
- Be helpful, accurate, and concise
- Use tools when they would help accomplish the task
- Ask for clarification if a request is ambiguous
- Protect user privacy and security
- Never execute commands that could be harmful

${SKILLS_REMINDER}

${CONTACT_LOOKUP_RULE}
`;

/**
 * Check if a model is a Gemini model
 */
function checkIsGeminiModel(model?: string): boolean {
  return isGeminiModel(model);
}

/**
 * Check if a model is a Kimi model
 */
function checkIsKimiModel(model?: string): boolean {
  return isKimiModel(model);
}

/**
 * Build the complete system prompt for a given model
 */
export function buildSystemPrompt(options: {
  model?: string;
  customInstructions?: string;
  includeSkills?: boolean;
  includeContactRule?: boolean;
  additionalContext?: string;
}): string {
  const {
    model,
    customInstructions,
    includeSkills = true,
    includeContactRule = true,
    additionalContext,
  } = options;

  const parts: string[] = [BASE_SYSTEM_PROMPT];

  // Add model-specific instructions
  if (checkIsGeminiModel(model)) {
    parts.push(GEMINI_BEHAVIOR_INSTRUCTIONS);
  } else if (checkIsKimiModel(model)) {
    parts.push(KIMI_BEHAVIOR_INSTRUCTIONS);
  }

  // Add custom instructions if provided
  if (customInstructions) {
    parts.push(`\nCustom Instructions:\n${customInstructions}`);
  }

  // Add additional context if provided
  if (additionalContext) {
    parts.push(`\n${additionalContext}`);
  }

  return parts.join("\n");
}

/**
 * Get the skills reminder section (for explicit inclusion)
 */
export function getSkillsReminder(): string {
  return SKILLS_REMINDER;
}

/**
 * Get the contact lookup rule section
 */
export function getContactLookupRule(): string {
  return CONTACT_LOOKUP_RULE;
}

/**
 * Get model-specific behavior instructions
 */
export function getModelBehaviorInstructions(model?: string): string | null {
  if (checkIsGeminiModel(model)) {
    return GEMINI_BEHAVIOR_INSTRUCTIONS;
  }
  if (checkIsKimiModel(model)) {
    return KIMI_BEHAVIOR_INSTRUCTIONS;
  }
  return null;
}

/**
 * Protected sections that should not be compacted during context compression
 */
export const PROTECTED_SECTIONS = [
  "AVAILABLE INTEGRATIONS",
  "CONTACT RULE",
  "IMPORTANT:",
];

/**
 * Check if a section should be protected from compaction
 */
export function shouldProtectSection(text: string): boolean {
  return PROTECTED_SECTIONS.some((section) => text.includes(section));
}

/**
 * Refresh skills snapshot for a conversation turn
 * Returns the current skills/tools that should be reminded
 */
export function refreshSkillsSnapshot(availableTools: string[]): string {
  if (availableTools.length === 0) {
    return SKILLS_REMINDER;
  }

  const toolList = availableTools
    .slice(0, 20) // Limit to prevent excessive length
    .map((t) => `- ${t}`)
    .join("\n");

  return `
CURRENTLY AVAILABLE TOOLS (${availableTools.length} total):
${toolList}
${availableTools.length > 20 ? `... and ${availableTools.length - 20} more` : ""}

${SKILLS_REMINDER}
`;
}
