#!/usr/bin/env node

/**
 * Clawdbot CLI Entry Point
 *
 * Multi-provider AI assistant with security features.
 */

import { Command } from "commander";
import chalk from "chalk";
import { config } from "dotenv";
import { createAuthCommand } from "./auth-cli.js";
import { createModelsCommand } from "./models-cli.js";
import { createChatCommand, createAskCommand } from "./chat-cli.js";
import { getDefaultModel } from "../agents/unified-provider.js";
import { listStoredProviders, resolveApiKey } from "../agents/model-auth.js";
import { isOllamaRunning } from "../providers/ollama.js";

// Load environment variables
config();

const VERSION = "1.0.0";

async function main() {
  const program = new Command();

  program
    .name("clawdbot")
    .description("Multi-provider AI assistant with security features")
    .version(VERSION);

  // Add subcommands
  program.addCommand(createAuthCommand());
  program.addCommand(createModelsCommand());
  program.addCommand(createChatCommand());
  program.addCommand(createAskCommand());

  // Status command
  program
    .command("status")
    .description("Show current configuration status")
    .action(async () => {
      console.log(chalk.bold("\nClawdbot Status\n"));

      // Default model
      const defaultModel = getDefaultModel();
      console.log(
        chalk.white("Default Model:"),
        chalk.cyan(`${defaultModel.provider}/${defaultModel.model}`)
      );

      // Configured providers
      const providers = ["google", "anthropic", "openai", "moonshot"];
      const configured: string[] = [];
      const unconfigured: string[] = [];

      for (const provider of providers) {
        const { apiKey } = resolveApiKey(provider);
        if (apiKey) {
          configured.push(provider);
        } else {
          unconfigured.push(provider);
        }
      }

      // Check Ollama
      const ollamaRunning = await isOllamaRunning();

      console.log(
        chalk.white("\nProviders:"),
        configured.length > 0
          ? chalk.green(configured.join(", "))
          : chalk.yellow("none configured")
      );

      if (unconfigured.length > 0) {
        console.log(chalk.gray(`  Not configured: ${unconfigured.join(", ")}`));
      }

      console.log(
        chalk.white("\nOllama:"),
        ollamaRunning ? chalk.green("running") : chalk.gray("not running")
      );

      console.log(chalk.bold("\nQuick Start:\n"));

      if (configured.length === 0 && !ollamaRunning) {
        console.log(chalk.yellow("No providers configured!"));
        console.log(chalk.gray("  Set up Google Gemini (recommended):"));
        console.log(chalk.white("    clawdbot auth set google YOUR_API_KEY\n"));
        console.log(chalk.gray("  Or set up Moonshot/Kimi:"));
        console.log(chalk.white("    clawdbot auth set moonshot YOUR_API_KEY\n"));
      } else {
        console.log(chalk.gray("  Start a chat:"));
        console.log(chalk.white("    clawdbot chat\n"));
        console.log(chalk.gray("  Ask a question:"));
        console.log(chalk.white("    clawdbot ask \"What is the capital of France?\"\n"));
        console.log(chalk.gray("  List models:"));
        console.log(chalk.white("    clawdbot models list\n"));
      }
    });

  // Setup wizard command
  program
    .command("setup")
    .description("Run the initial setup wizard")
    .action(async () => {
      const inquirer = await import("inquirer");

      console.log(chalk.bold("\nClawdbot Setup Wizard\n"));
      console.log(
        chalk.gray(
          "This wizard will help you configure your AI providers.\n"
        )
      );

      // Ask for Google API key first (default provider)
      const { setupGoogle } = await inquirer.default.prompt([
        {
          type: "confirm",
          name: "setupGoogle",
          message: "Set up Google Gemini (recommended default)?",
          default: true,
        },
      ]);

      if (setupGoogle) {
        console.log(
          chalk.gray("\nGet your API key from: https://aistudio.google.com/app/apikey\n")
        );
        const { googleKey } = await inquirer.default.prompt([
          {
            type: "password",
            name: "googleKey",
            message: "Google API Key:",
            mask: "*",
          },
        ]);

        if (googleKey) {
          const { storeApiKey } = await import("../agents/model-auth.js");
          storeApiKey("google", googleKey);
          console.log(chalk.green("Google API key saved!\n"));
        }
      }

      // Ask for Moonshot/Kimi
      const { setupMoonshot } = await inquirer.default.prompt([
        {
          type: "confirm",
          name: "setupMoonshot",
          message: "Set up Moonshot/Kimi?",
          default: false,
        },
      ]);

      if (setupMoonshot) {
        console.log(
          chalk.gray("\nGet your API key from: https://platform.moonshot.ai\n")
        );
        const { moonshotKey } = await inquirer.default.prompt([
          {
            type: "password",
            name: "moonshotKey",
            message: "Moonshot API Key:",
            mask: "*",
          },
        ]);

        if (moonshotKey) {
          const { storeApiKey } = await import("../agents/model-auth.js");
          storeApiKey("moonshot", moonshotKey);
          console.log(chalk.green("Moonshot API key saved!\n"));
        }
      }

      // Ask for Anthropic
      const { setupAnthropic } = await inquirer.default.prompt([
        {
          type: "confirm",
          name: "setupAnthropic",
          message: "Set up Anthropic Claude?",
          default: false,
        },
      ]);

      if (setupAnthropic) {
        console.log(
          chalk.gray("\nGet your API key from: https://console.anthropic.com\n")
        );
        const { anthropicKey } = await inquirer.default.prompt([
          {
            type: "password",
            name: "anthropicKey",
            message: "Anthropic API Key:",
            mask: "*",
          },
        ]);

        if (anthropicKey) {
          const { storeApiKey } = await import("../agents/model-auth.js");
          storeApiKey("anthropic", anthropicKey);
          console.log(chalk.green("Anthropic API key saved!\n"));
        }
      }

      console.log(chalk.bold("\nSetup complete!\n"));
      console.log(chalk.gray("Try:"));
      console.log(chalk.white("  clawdbot status"));
      console.log(chalk.white("  clawdbot chat"));
      console.log(chalk.white("  clawdbot ask \"Hello, world!\"\n"));
    });

  // Parse and execute
  await program.parseAsync(process.argv);
}

main().catch((error) => {
  console.error(chalk.red("Error:"), error.message);
  process.exit(1);
});
