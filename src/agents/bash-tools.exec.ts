/**
 * Bash/Shell Execution Tools with Exec Source Guard
 *
 * Provides shell command execution with security checks via the exec source guard.
 */

import { exec, spawn } from "child_process";
import { promisify } from "util";
import {
  ExecSourceContext,
  isExecAllowed,
  requireExecSourceAllowed,
  getExecDenialReason,
} from "./exec-source-guard.js";

const execAsync = promisify(exec);

export interface ExecOptions {
  /** Working directory for the command */
  cwd?: string;
  /** Environment variables */
  env?: Record<string, string>;
  /** Timeout in milliseconds */
  timeout?: number;
  /** Maximum output buffer size */
  maxBuffer?: number;
  /** Shell to use */
  shell?: string;
}

export interface ExecResult {
  /** Command stdout */
  stdout: string;
  /** Command stderr */
  stderr: string;
  /** Exit code */
  exitCode: number;
  /** Whether the command was successful */
  success: boolean;
  /** Error message if failed */
  error?: string;
}

/** Default timeout for commands (30 seconds) */
const DEFAULT_TIMEOUT = 30_000;

/** Default max buffer size (10MB) */
const DEFAULT_MAX_BUFFER = 10 * 1024 * 1024;

/** Commands that are always blocked for security */
const BLOCKED_COMMANDS = [
  "rm -rf /",
  "rm -rf /*",
  "mkfs",
  "dd if=/dev/zero",
  ":(){:|:&};:",
  "chmod -R 777 /",
  "wget -O- | sh",
  "curl | sh",
];

/** Patterns that indicate potentially dangerous commands */
const DANGEROUS_PATTERNS = [
  /rm\s+-[rf]+\s+\/[^\/]*/i,
  />\s*\/dev\/sd[a-z]/i,
  /mkfs\./i,
  /dd\s+if=.*of=\/dev/i,
];

/**
 * Check if a command is blocked
 */
function isCommandBlocked(command: string): boolean {
  const lowerCmd = command.toLowerCase().trim();

  // Check exact matches
  for (const blocked of BLOCKED_COMMANDS) {
    if (lowerCmd.includes(blocked)) {
      return true;
    }
  }

  // Check patterns
  for (const pattern of DANGEROUS_PATTERNS) {
    if (pattern.test(command)) {
      return true;
    }
  }

  return false;
}

/**
 * Execute a shell command with source guard protection
 *
 * @param command - The command to execute
 * @param context - The exec source context for authorization
 * @param options - Execution options
 */
export async function executeCommand(
  command: string,
  context: ExecSourceContext,
  options: ExecOptions = {}
): Promise<ExecResult> {
  // Check exec source authorization
  requireExecSourceAllowed(context);

  // Check for blocked commands
  if (isCommandBlocked(command)) {
    return {
      stdout: "",
      stderr: "Command blocked for security reasons",
      exitCode: 1,
      success: false,
      error: "This command has been blocked because it could be destructive.",
    };
  }

  const {
    cwd = process.cwd(),
    env = process.env as Record<string, string>,
    timeout = DEFAULT_TIMEOUT,
    maxBuffer = DEFAULT_MAX_BUFFER,
    shell = "/bin/bash",
  } = options;

  try {
    const { stdout, stderr } = await execAsync(command, {
      cwd,
      env,
      timeout,
      maxBuffer,
      shell,
    });

    return {
      stdout: stdout.toString(),
      stderr: stderr.toString(),
      exitCode: 0,
      success: true,
    };
  } catch (error: unknown) {
    const execError = error as { stdout?: Buffer; stderr?: Buffer; code?: number; message?: string };

    return {
      stdout: execError.stdout?.toString() || "",
      stderr: execError.stderr?.toString() || execError.message || "Unknown error",
      exitCode: execError.code || 1,
      success: false,
      error: execError.message,
    };
  }
}

/**
 * Execute a command without source guard (for internal use only)
 * WARNING: Only use this for commands that originate from the system itself
 */
export async function executeInternalCommand(
  command: string,
  options: ExecOptions = {}
): Promise<ExecResult> {
  // Still check for blocked commands
  if (isCommandBlocked(command)) {
    return {
      stdout: "",
      stderr: "Command blocked for security reasons",
      exitCode: 1,
      success: false,
      error: "This command has been blocked because it could be destructive.",
    };
  }

  const {
    cwd = process.cwd(),
    env = process.env as Record<string, string>,
    timeout = DEFAULT_TIMEOUT,
    maxBuffer = DEFAULT_MAX_BUFFER,
    shell = "/bin/bash",
  } = options;

  try {
    const { stdout, stderr } = await execAsync(command, {
      cwd,
      env,
      timeout,
      maxBuffer,
      shell,
    });

    return {
      stdout: stdout.toString(),
      stderr: stderr.toString(),
      exitCode: 0,
      success: true,
    };
  } catch (error: unknown) {
    const execError = error as { stdout?: Buffer; stderr?: Buffer; code?: number; message?: string };

    return {
      stdout: execError.stdout?.toString() || "",
      stderr: execError.stderr?.toString() || execError.message || "Unknown error",
      exitCode: execError.code || 1,
      success: false,
      error: execError.message,
    };
  }
}

/**
 * Check if a command would be allowed to execute
 */
export function canExecuteCommand(
  command: string,
  context: ExecSourceContext
): { allowed: boolean; reason?: string } {
  // Check source authorization
  if (!isExecAllowed(context)) {
    return {
      allowed: false,
      reason: getExecDenialReason(context),
    };
  }

  // Check for blocked commands
  if (isCommandBlocked(command)) {
    return {
      allowed: false,
      reason: "Command blocked for security reasons",
    };
  }

  return { allowed: true };
}

/**
 * Create the exec tool definition for AI agents
 */
export function createExecToolDefinition() {
  return {
    name: "exec",
    description:
      "Execute a shell command. Only available from CLI/terminal or authorized Telegram user.",
    parameters: {
      type: "object" as const,
      properties: {
        command: {
          type: "string",
          description: "The shell command to execute",
        },
        cwd: {
          type: "string",
          description: "Working directory for the command (optional)",
        },
        timeout: {
          type: "number",
          description: "Timeout in milliseconds (default: 30000)",
        },
      },
      required: ["command"],
    },
  };
}

/**
 * Handle exec tool call from AI agent
 */
export async function handleExecToolCall(
  args: { command: string; cwd?: string; timeout?: number },
  context: ExecSourceContext
): Promise<ExecResult> {
  return executeCommand(args.command, context, {
    cwd: args.cwd,
    timeout: args.timeout,
  });
}
