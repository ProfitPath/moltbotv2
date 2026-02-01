/**
 * CLI Models Commands
 *
 * Provides commands for listing and managing models.
 */

import { Command } from "commander";
import chalk from "chalk";
import { listAvailableModels, getDefaultModel } from "../agents/unified-provider.js";
import { resolveModel, MODEL_SHORTCUTS } from "../agents/model-selection.js";
import { getAuthStore } from "../agents/model-auth.js";
import { buildProvidersRegistry, GOOGLE_MODELS, ANTHROPIC_MODELS, OPENAI_MODELS } from "../agents/models-config.providers.js";
import { MOONSHOT_MODELS } from "../providers/moonshot.js";
import { OLLAMA_MODELS } from "../providers/ollama.js";

/**
 * Create the models command
 */
export function createModelsCommand(): Command {
  const models = new Command("models")
    .description("List and manage AI models");

  // models list
  models
    .command("list")
    .description("List all available models")
    .option("-p, --provider <provider>", "Filter by provider")
    .option("-a, --all", "Show all models, including unconfigured providers")
    .action(async (options: { provider?: string; all?: boolean }) => {
      console.log(chalk.bold("\nAvailable Models:\n"));

      if (options.all) {
        // Show all models from all providers
        await showAllModels(options.provider);
      } else {
        // Show only models from configured providers
        const availableModels = await listAvailableModels();

        if (availableModels.length === 0) {
          console.log(chalk.yellow("No models available. Configure a provider first:"));
          console.log(chalk.gray("  clawdbot auth set google YOUR_API_KEY"));
          console.log(chalk.gray("  clawdbot auth set moonshot YOUR_API_KEY"));
          return;
        }

        // Group by provider
        const byProvider = new Map<string, typeof availableModels>();
        for (const m of availableModels) {
          if (options.provider && m.provider !== options.provider) continue;
          if (!byProvider.has(m.provider)) {
            byProvider.set(m.provider, []);
          }
          byProvider.get(m.provider)!.push(m);
        }

        // Display
        for (const [provider, providerModels] of byProvider) {
          console.log(chalk.cyan(`${provider}:`));
          for (const m of providerModels) {
            const contextK = Math.floor(m.contextWindow / 1000);
            console.log(
              `  ${chalk.white(m.model.padEnd(35))} ${chalk.gray(m.name.padEnd(25))} ${chalk.gray(`${contextK}K ctx`)}`
            );
          }
          console.log();
        }
      }

      // Show default
      const defaultModel = getDefaultModel();
      console.log(
        chalk.gray(`Default: ${defaultModel.provider}/${defaultModel.model}\n`)
      );
    });

  // models info <model>
  models
    .command("info <model>")
    .description("Show detailed information about a model")
    .action((modelString: string) => {
      const { provider, model } = resolveModel(modelString);

      console.log(chalk.bold(`\nModel: ${provider}/${model}\n`));

      // Find model config
      const allModels = [
        ...GOOGLE_MODELS.map((m) => ({ ...m, provider: "google" })),
        ...ANTHROPIC_MODELS.map((m) => ({ ...m, provider: "anthropic" })),
        ...OPENAI_MODELS.map((m) => ({ ...m, provider: "openai" })),
        ...MOONSHOT_MODELS.map((m) => ({ ...m, provider: "moonshot" })),
        ...OLLAMA_MODELS.map((m) => ({ ...m, provider: "ollama", input: ["text"], reasoning: false })),
      ];

      const modelConfig = allModels.find(
        (m) => m.id === model && m.provider === provider
      );

      if (modelConfig) {
        console.log(`  Provider:       ${provider}`);
        console.log(`  Model ID:       ${modelConfig.id}`);
        console.log(`  Name:           ${modelConfig.name}`);
        console.log(`  Context Window: ${(modelConfig.contextWindow / 1000).toFixed(0)}K tokens`);
        if ("input" in modelConfig) {
          console.log(`  Input Types:    ${(modelConfig.input as string[]).join(", ")}`);
        }
        if ("reasoning" in modelConfig) {
          console.log(`  Reasoning:      ${modelConfig.reasoning ? "Yes" : "No"}`);
        }
        if (modelConfig.description) {
          console.log(`  Description:    ${modelConfig.description}`);
        }
      } else {
        console.log(chalk.yellow(`  Model "${model}" not found in catalog.`));
        console.log(chalk.gray("  It may still work if the provider supports it."));
      }

      console.log();
    });

  // models shortcuts
  models
    .command("shortcuts")
    .description("List available model shortcuts")
    .action(() => {
      console.log(chalk.bold("\nModel Shortcuts:\n"));

      const shortcuts = Object.entries(MODEL_SHORTCUTS);
      const byProvider = new Map<string, Array<[string, { provider: string; model: string }]>>();

      for (const [shortcut, target] of shortcuts) {
        if (!byProvider.has(target.provider)) {
          byProvider.set(target.provider, []);
        }
        byProvider.get(target.provider)!.push([shortcut, target]);
      }

      for (const [provider, providerShortcuts] of byProvider) {
        console.log(chalk.cyan(`${provider}:`));
        for (const [shortcut, target] of providerShortcuts) {
          console.log(
            `  ${chalk.white(shortcut.padEnd(20))} → ${chalk.gray(`${target.provider}/${target.model}`)}`
          );
        }
        console.log();
      }
    });

  // models resolve <model>
  models
    .command("resolve <model>")
    .description("Resolve a model shortcut or alias to its full name")
    .action((modelString: string) => {
      const { provider, model } = resolveModel(modelString);
      console.log(`${provider}/${model}`);
    });

  return models;
}

/**
 * Show all models from all providers (including unconfigured)
 */
async function showAllModels(filterProvider?: string): Promise<void> {
  const providers = [
    { name: "google", models: GOOGLE_MODELS },
    { name: "anthropic", models: ANTHROPIC_MODELS },
    { name: "openai", models: OPENAI_MODELS },
    { name: "moonshot", models: MOONSHOT_MODELS },
    { name: "ollama", models: OLLAMA_MODELS },
  ];

  const authStore = getAuthStore();
  const configuredProviders = await buildProvidersRegistry(authStore);

  for (const { name, models } of providers) {
    if (filterProvider && name !== filterProvider) continue;

    const isConfigured = !!configuredProviders[name];
    const status = isConfigured ? chalk.green("●") : chalk.gray("○");

    console.log(`${status} ${chalk.cyan(name)}:`);

    for (const m of models) {
      const contextK = Math.floor(m.contextWindow / 1000);
      console.log(
        `    ${chalk.white(m.id.padEnd(35))} ${chalk.gray(m.name.padEnd(25))} ${chalk.gray(`${contextK}K ctx`)}`
      );
    }
    console.log();
  }

  console.log(chalk.gray("● = configured, ○ = not configured\n"));
}
