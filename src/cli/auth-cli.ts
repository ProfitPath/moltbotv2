/**
 * CLI Authentication Commands
 *
 * Provides commands for managing API keys for all providers.
 */

import { Command } from "commander";
import chalk from "chalk";
import inquirer from "inquirer";
import {
  storeApiKey,
  deleteApiKey,
  resolveApiKey,
  listStoredProviders,
  validateApiKeyFormat,
  KNOWN_PROVIDERS,
  isKnownProvider,
  getEnvVarName,
} from "../agents/model-auth.js";

/**
 * Known providers for help text
 */
const PROVIDER_HELP = `
Supported providers:
  - google     Google Gemini (AI Studio / Vertex AI)
  - anthropic  Anthropic Claude
  - openai     OpenAI GPT models
  - moonshot   Moonshot AI / Kimi models
  - ollama     Local Ollama (no key required)

Environment variables:
  - GOOGLE_API_KEY     for Google
  - ANTHROPIC_API_KEY  for Anthropic
  - OPENAI_API_KEY     for OpenAI
  - MOONSHOT_API_KEY   for Moonshot/Kimi
`;

/**
 * Create the auth command
 */
export function createAuthCommand(): Command {
  const auth = new Command("auth")
    .description("Manage API keys for AI providers");

  // auth set <provider> <key>
  auth
    .command("set <provider> [key]")
    .description("Store an API key for a provider")
    .action(async (provider: string, key?: string) => {
      const providerLower = provider.toLowerCase();

      // Check if provider is known
      if (!isKnownProvider(providerLower) && providerLower !== "kimi") {
        console.log(
          chalk.yellow(`Warning: "${provider}" is not a recognized provider.`)
        );
        console.log(chalk.gray(`Known providers: ${KNOWN_PROVIDERS.join(", ")}`));
      }

      // Handle Ollama specially
      if (providerLower === "ollama") {
        console.log(chalk.yellow("Ollama does not require an API key."));
        console.log(chalk.gray("Just make sure Ollama is running locally."));
        return;
      }

      // Prompt for key if not provided
      let apiKey = key;
      if (!apiKey) {
        const answers = await inquirer.prompt([
          {
            type: "password",
            name: "apiKey",
            message: `Enter API key for ${provider}:`,
            mask: "*",
          },
        ]);
        apiKey = answers.apiKey;
      }

      if (!apiKey) {
        console.log(chalk.red("No API key provided."));
        return;
      }

      // Validate key format
      const validation = validateApiKeyFormat(providerLower, apiKey);
      if (!validation.valid) {
        console.log(chalk.yellow(`Warning: ${validation.message}`));
        const confirm = await inquirer.prompt([
          {
            type: "confirm",
            name: "proceed",
            message: "Store anyway?",
            default: false,
          },
        ]);
        if (!confirm.proceed) {
          return;
        }
      }

      // Store the key
      storeApiKey(providerLower, apiKey);
      console.log(chalk.green(`API key stored for ${provider}.`));
    });

  // auth remove <provider>
  auth
    .command("remove <provider>")
    .alias("delete")
    .description("Remove a stored API key")
    .action((provider: string) => {
      const success = deleteApiKey(provider);
      if (success) {
        console.log(chalk.green(`API key removed for ${provider}.`));
      } else {
        console.log(chalk.yellow(`No stored key found for ${provider}.`));
      }
    });

  // auth list
  auth
    .command("list")
    .description("List configured providers")
    .action(async () => {
      const storedProviders = listStoredProviders();

      console.log(chalk.bold("\nConfigured Providers:\n"));

      for (const provider of KNOWN_PROVIDERS) {
        const { apiKey, source } = resolveApiKey(provider);
        const hasKey = !!apiKey;
        const status = hasKey ? chalk.green("✓") : chalk.gray("✗");
        const sourceText = hasKey ? chalk.gray(` (${source})`) : "";

        console.log(`  ${status} ${provider}${sourceText}`);
      }

      // Show any additional stored providers
      const extraProviders = storedProviders.filter(
        (p) => !KNOWN_PROVIDERS.includes(p as (typeof KNOWN_PROVIDERS)[number])
      );
      if (extraProviders.length > 0) {
        console.log(chalk.gray("\n  Other stored:"));
        for (const provider of extraProviders) {
          console.log(`    ${chalk.green("✓")} ${provider}`);
        }
      }

      console.log();
    });

  // auth show <provider>
  auth
    .command("show <provider>")
    .description("Show API key status for a provider (masked)")
    .action((provider: string) => {
      const { apiKey, source } = resolveApiKey(provider);

      if (!apiKey) {
        console.log(chalk.yellow(`No API key configured for ${provider}.`));
        const envVar = getEnvVarName(provider);
        if (envVar) {
          console.log(chalk.gray(`You can set it via: ${envVar} environment variable`));
        }
        console.log(chalk.gray(`Or run: clawdbot auth set ${provider} YOUR_KEY`));
        return;
      }

      // Mask the key for display
      const masked =
        apiKey.substring(0, 4) +
        "*".repeat(Math.max(0, apiKey.length - 8)) +
        apiKey.substring(apiKey.length - 4);

      console.log(chalk.bold(`\n${provider}:`));
      console.log(`  Key: ${masked}`);
      console.log(`  Source: ${source}`);
      console.log();
    });

  // auth help
  auth
    .command("help")
    .description("Show help for auth commands")
    .action(() => {
      console.log(PROVIDER_HELP);
    });

  return auth;
}
