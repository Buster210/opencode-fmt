import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface PluginConfig {
	stripEmojis: boolean;
	alignTables: boolean;
	concealmentAware: boolean;
	logging: boolean;
}

export const DEFAULT_CONFIG: PluginConfig = {
	stripEmojis: true,
	alignTables: true,
	concealmentAware: true,
	logging: false,
};

export function getConfigDir(): string {
	const configDir = path.join(os.homedir(), ".config", "opencode", "fmt");
	fs.mkdirSync(configDir, { recursive: true });
	return configDir;
}

export function loadConfig(): PluginConfig {
	const configDir = getConfigDir();
	const configPath = path.join(configDir, "config.json");

	if (!fs.existsSync(configPath)) {
		fs.writeFileSync(
			configPath,
			JSON.stringify(DEFAULT_CONFIG, null, "\t"),
			"utf-8",
		);
		return { ...DEFAULT_CONFIG };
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
	for (const [key, value] of Object.entries(rawConfig)) {
		if (typeof value === "object" && value !== null && !Array.isArray(value)) {
			throw new Error(
				`[opencode-fmt] Config Error: Nested object at "${key}". Only flat keys allowed.`,
			);
		}
		if (Object.hasOwn(DEFAULT_CONFIG, key)) {
			const expectedType = typeof DEFAULT_CONFIG[key as keyof PluginConfig];
			if (typeof value === expectedType) {
				(finalConfig as unknown as Record<string, unknown>)[key] = value;
			} else {
				throw new Error(
					`[opencode-fmt] Config Error: Invalid type for "${key}". Expected ${expectedType}, got ${typeof value}.`,
				);
			}
		} else {
			(finalConfig as unknown as Record<string, unknown>)[key] = value;
		}
	}
	return finalConfig as PluginConfig;
}
