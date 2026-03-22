import fs from "node:fs";
import path from "node:path";

export interface PluginConfig {
  stripEmojis: boolean;
  alignTables: boolean;
  logMetrics: boolean;
}

export const DEFAULT_CONFIG: PluginConfig = {
  stripEmojis: true,
  alignTables: true,
  logMetrics: false,
};

export function loadConfig(pluginDir: string): PluginConfig {
  const configPath = path.join(pluginDir, "config.json");

  if (!fs.existsSync(configPath)) {
    throw new Error(`[opencode-fmt] Configuration file "config.json" is missing. Please create it in the project root.`);
  }

  let rawConfig: any = {};
  try {
    rawConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
  } catch (err) {
    throw new Error(`[opencode-fmt] Failed to parse config.json: ${err instanceof Error ? err.message : String(err)}`);
  }

  const finalConfig = { ...DEFAULT_CONFIG, ...rawConfig };

  for (const [key, value] of Object.entries(finalConfig)) {
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      throw new Error(`[opencode-fmt] Config Error: Nested object at "${key}". Only flat keys allowed.`);
    }
  }

  return finalConfig as PluginConfig;
}
