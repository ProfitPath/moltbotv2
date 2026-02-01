/**
 * FEATURE 4: Tool Call Limits for Gemini
 *
 * Prevent Gemini from making too many tool calls in a single turn
 * (it tends to "try everything").
 */

/** Default max tool calls per turn for Gemini models */
export const DEFAULT_GEMINI_MAX_TOOL_CALLS_PER_TURN = 12;

/** Default max tool calls per turn for other models */
export const DEFAULT_MAX_TOOL_CALLS_PER_TURN = 50;

/** Maximum total tool calls allowed in a conversation */
export const MAX_TOTAL_TOOL_CALLS = 500;

/** Warning threshold for tool calls (show warning after this many) */
export const TOOL_CALL_WARNING_THRESHOLD = 100;

/**
 * Resolve the maximum tool calls per turn for a given model
 */
export function resolveMaxToolCallsPerTurn(model: string): number {
  const lower = model.toLowerCase();

  if (lower.includes("gemini") || lower.includes("google")) {
    return DEFAULT_GEMINI_MAX_TOOL_CALLS_PER_TURN;
  }

  // Kimi models also benefit from limits
  if (lower.includes("kimi") || lower.includes("moonshot")) {
    return 15; // Slightly higher than Gemini
  }

  return DEFAULT_MAX_TOOL_CALLS_PER_TURN;
}

/**
 * Check if the model should have tool call limits enforced
 */
export function shouldEnforceToolLimit(model: string): boolean {
  const lower = model.toLowerCase();
  return (
    lower.includes("gemini") ||
    lower.includes("google") ||
    lower.includes("kimi") ||
    lower.includes("moonshot")
  );
}

/**
 * Get message to inject when tool call limit is reached
 */
export function getToolLimitMessage(currentCount: number, limit: number): string {
  return (
    `[System: You have made ${currentCount} tool calls this turn, reaching the limit of ${limit}. ` +
    `Please stop making tool calls and provide a summary of what you've accomplished and what remains to be done. ` +
    `If you need to make more tool calls, explain your plan first.]`
  );
}

/**
 * Tool call tracker for a conversation turn
 */
export class ToolCallTracker {
  private turnCount: number = 0;
  private totalCount: number = 0;
  private readonly model: string;
  private readonly maxPerTurn: number;

  constructor(model: string) {
    this.model = model;
    this.maxPerTurn = resolveMaxToolCallsPerTurn(model);
  }

  /**
   * Record a tool call and check if limit is reached
   */
  recordCall(): { allowed: boolean; message?: string } {
    this.turnCount++;
    this.totalCount++;

    if (this.turnCount > this.maxPerTurn && shouldEnforceToolLimit(this.model)) {
      return {
        allowed: false,
        message: getToolLimitMessage(this.turnCount, this.maxPerTurn),
      };
    }

    if (this.totalCount > MAX_TOTAL_TOOL_CALLS) {
      return {
        allowed: false,
        message: `[System: Maximum total tool calls (${MAX_TOTAL_TOOL_CALLS}) reached. Please complete your current task.]`,
      };
    }

    if (this.totalCount === TOOL_CALL_WARNING_THRESHOLD) {
      console.warn(
        `[Warning] ${TOOL_CALL_WARNING_THRESHOLD} tool calls made in this conversation`
      );
    }

    return { allowed: true };
  }

  /**
   * Reset turn counter (call at start of new turn)
   */
  resetTurn(): void {
    this.turnCount = 0;
  }

  /**
   * Get current counts
   */
  getCounts(): { turn: number; total: number; maxPerTurn: number } {
    return {
      turn: this.turnCount,
      total: this.totalCount,
      maxPerTurn: this.maxPerTurn,
    };
  }

  /**
   * Check if turn limit would be exceeded
   */
  wouldExceedLimit(): boolean {
    return (
      shouldEnforceToolLimit(this.model) && this.turnCount >= this.maxPerTurn
    );
  }
}
