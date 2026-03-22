import fs from "node:fs";
import path from "node:path";

export interface PluginConfig {
	stripEmojis: boolean;
	alignTables: boolean;
	logging: boolean;
}

export const DEFAULT_CONFIG: PluginConfig = {
	stripEmojis: true,
	alignTables: true,
	logging: false,
};

export function loadConfig(pluginDir: string): PluginConfig {
	const configPath = path.join(pluginDir, "config.json");

	if (!fs.existsSync(configPath)) {
		throw new Error(
			`[opencode-fmt] Configuration file "config.json" is missing. Please create it in the project root.`,
		);
	}

	let rawConfig: Record<string, unknown> = {};
	try {
		const fileContent = fs.readFileSync(configPath, "utf-8");
		const parsedConfig = JSON.parse(fileContent);
		if (typeof parsedConfig === "object" && parsedConfig !== null) {
			rawConfig = parsedConfig as Record<string, unknown>;
		} else {
			throw new Error("Config file content is not a valid JSON object.");
		}
	} catch (err) {
		throw new Error(
			`[opencode-fmt] Failed to parse config.json: ${err instanceof Error ? err.message : String(err)}`,
		);
	}

	const finalConfig: PluginConfig = { ...DEFAULT_CONFIG };

	for (const key of Object.keys(DEFAULT_CONFIG) as Array<keyof PluginConfig>) {
		if (Object.hasOwn(rawConfig, key)) {
			const value = rawConfig[key];
			if (typeof value === typeof DEFAULT_CONFIG[key]) {
				(finalConfig[key] as unknown) = value;
			} else {
				throw new Error(
					`[opencode-fmt] Config Error: Invalid type for "${key}". Expected ${typeof DEFAULT_CONFIG[key]}, got ${typeof value}.`,
				);
			}
		}
	}

	for (const [key, value] of Object.entries(rawConfig)) {
		if (typeof value === "object" && value !== null && !Array.isArray(value)) {
			throw new Error(
				`[opencode-fmt] Config Error: Nested object at "${key}". Only flat keys allowed.`,
			);
		}
		(finalConfig as unknown as Record<string, unknown>)[key] = value;
	}

	return finalConfig as PluginConfig;
}
