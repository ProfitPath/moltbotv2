/**
 * CLI Chat Commands
 *
 * Provides interactive chat functionality with the AI models.
 */

import { Command } from "commander";
import chalk from "chalk";
import inquirer from "inquirer";
import {
  createCompletion,
  getDefaultModel,
  Message,
} from "../agents/unified-provider.js";
import { buildSystemPrompt } from "../agents/system-prompt.js";
import { resolveModel } from "../agents/model-selection.js";
import { createExecContext, isExecAllowed } from "../agents/exec-source-guard.js";

/**
 * Create the chat command
 */
export function createChatCommand(): Command {
  const chat = new Command("chat")
    .description("Start an interactive chat session")
    .option("-m, --model <model>", "Model to use (e.g., gemini, kimi, claude)")
    .option("-s, --system <prompt>", "Custom system prompt")
    .action(async (options: { model?: string; system?: string }) => {
      const defaultModel = getDefaultModel();
      const modelString = options.model || `${defaultModel.provider}/${defaultModel.model}`;
      const { provider, model } = resolveModel(modelString);

      console.log(chalk.bold(`\nClawdbot Chat`));
      console.log(chalk.gray(`Model: ${provider}/${model}`));
      console.log(chalk.gray(`Type "exit" or "quit" to end the session`));
      console.log(chalk.gray(`Type "/model <name>" to switch models`));
      console.log(chalk.gray(`Type "/clear" to clear history`));
      console.log();

      const messages: Message[] = [];
      let currentModel = modelString;
      let currentProvider = provider;

      // Build system prompt
      const systemPrompt = options.system || buildSystemPrompt({ model });

      while (true) {
        const { input } = await inquirer.prompt([
          {
            type: "input",
            name: "input",
            message: chalk.cyan("You:"),
          },
        ]);

        const trimmed = input.trim();

        // Handle exit
        if (trimmed === "exit" || trimmed === "quit" || trimmed === "/exit") {
          console.log(chalk.gray("\nGoodbye!\n"));
          break;
        }

        // Handle /model command
        if (trimmed.startsWith("/model ")) {
          const newModel = trimmed.slice(7).trim();
          if (newModel) {
            const resolved = resolveModel(newModel);
            currentModel = `${resolved.provider}/${resolved.model}`;
            currentProvider = resolved.provider;
            console.log(chalk.gray(`Switched to ${currentModel}\n`));
          }
          continue;
        }

        // Handle /clear command
        if (trimmed === "/clear") {
          messages.length = 0;
          console.log(chalk.gray("History cleared.\n"));
          continue;
        }

        // Handle empty input
        if (!trimmed) {
          continue;
        }

        // Add user message
        messages.push({ role: "user", content: trimmed });

        try {
          // Create completion
          const result = await createCompletion({
            model: currentModel,
            messages,
            systemPrompt,
          });

          // Add assistant response
          messages.push({ role: "assistant", content: result.content });

          // Display response
          console.log();
          console.log(chalk.green("Assistant:"), result.content);
          console.log();

          // Show usage if available
          if (result.usage) {
            console.log(
              chalk.gray(
                `[${result.usage.totalTokens} tokens | ${result.provider}/${result.model}]`
              )
            );
            console.log();
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          console.log(chalk.red(`\nError: ${errorMessage}\n`));
        }
      }
    });

  return chat;
}

/**
 * Create a one-shot ask command
 */
export function createAskCommand(): Command {
  const ask = new Command("ask")
    .description("Ask a single question")
    .argument("<question...>", "The question to ask")
    .option("-m, --model <model>", "Model to use")
    .action(async (questionParts: string[], options: { model?: string }) => {
      const question = questionParts.join(" ");
      const defaultModel = getDefaultModel();
      const modelString = options.model || `${defaultModel.provider}/${defaultModel.model}`;
      const { provider, model } = resolveModel(modelString);

      try {
        const result = await createCompletion({
          model: modelString,
          messages: [{ role: "user", content: question }],
          systemPrompt: buildSystemPrompt({ model }),
        });

        console.log(result.content);

        if (result.usage) {
          console.log(
            chalk.gray(
              `\n[${result.usage.totalTokens} tokens | ${result.provider}/${result.model}]`
            )
          );
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(chalk.red(`Error: ${errorMessage}`));
        process.exit(1);
      }
    });

  return ask;
}
