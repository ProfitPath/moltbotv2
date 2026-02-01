/**
 * FEATURE 1: Security - Exec Source Guard
 *
 * Only allow shell command execution from trusted sources to prevent prompt injection attacks.
 *
 * Allowed sources:
 * - CLI/Terminal
 * - Authorized Telegram user ID: 5490914301
 *
 * Blocked sources:
 * - Webchat
 * - Email content
 * - Web pages / documents
 * - Any other Telegram user
 * - Discord, Slack, etc.
 */

export interface ExecSourceContext {
  /** The message provider source (telegram, webchat, email, etc.) */
  messageProvider?: string;
  /** Session key for tracking */
  sessionKey?: string;
  /** User ID from the provider (Telegram user ID, etc.) */
  userId?: string;
  /** Additional metadata about the source */
  metadata?: Record<string, unknown>;
}

/** The only Telegram user authorized to execute commands */
const ALLOWED_TELEGRAM_USER_ID = "5490914301";

/** List of CLI/terminal source identifiers */
const CLI_SOURCES = ["cli", "terminal", "console", "local", "repl"];

/** List of explicitly blocked sources */
const BLOCKED_SOURCES = [
  "webchat",
  "email",
  "web",
  "document",
  "discord",
  "slack",
  "whatsapp",
  "sms",
  "api",
  "webhook",
];

/**
 * Check if command execution is allowed from the given context
 */
export function isExecAllowed(context: ExecSourceContext): boolean {
  const provider = context.messageProvider?.toLowerCase();

  // CLI/terminal always allowed (no provider or explicit CLI source)
  if (!provider || CLI_SOURCES.includes(provider)) {
    return true;
  }

  // Telegram only if authorized user
  if (provider === "telegram") {
    return context.userId === ALLOWED_TELEGRAM_USER_ID;
  }

  // Block everything else
  return false;
}

/**
 * Get the allowed Telegram user ID (for reference)
 */
export function getAllowedTelegramUserId(): string {
  return ALLOWED_TELEGRAM_USER_ID;
}

/**
 * Get a human-readable reason why execution was denied
 */
export function getExecDenialReason(context: ExecSourceContext): string {
  const provider = context.messageProvider || "unknown";

  if (provider === "telegram" && context.userId !== ALLOWED_TELEGRAM_USER_ID) {
    return `Telegram user ${context.userId} is not authorized. Only user ${ALLOWED_TELEGRAM_USER_ID} can execute commands.`;
  }

  if (BLOCKED_SOURCES.includes(provider.toLowerCase())) {
    return `Command execution from ${provider} is not allowed for security reasons.`;
  }

  return `Command execution from source "${provider}" is not permitted.`;
}

/**
 * Require that command execution is allowed, throwing an error if not
 */
export function requireExecSourceAllowed(context: ExecSourceContext): void {
  if (!isExecAllowed(context)) {
    const provider = context.messageProvider || "unknown";
    throw new Error(
      `Command execution denied: Command execution not allowed from source: ${provider}. ` +
        `Only CLI/terminal and authorized Telegram user (${ALLOWED_TELEGRAM_USER_ID}) can execute commands.`
    );
  }
}

/**
 * Create an ExecSourceContext from request metadata
 */
export function createExecContext(
  provider?: string,
  userId?: string,
  sessionKey?: string
): ExecSourceContext {
  return {
    messageProvider: provider,
    userId,
    sessionKey,
  };
}

/**
 * Validate and sanitize an exec context
 */
export function validateExecContext(
  context: ExecSourceContext
): ExecSourceContext {
  return {
    messageProvider: context.messageProvider?.trim().toLowerCase(),
    userId: context.userId?.trim(),
    sessionKey: context.sessionKey,
    metadata: context.metadata,
  };
}
