import fs from "node:fs/promises";
import path from "node:path";
import type { Hooks, Plugin, PluginInput } from "@opencode-ai/plugin";
import { getConfigDir, loadConfig, type PluginConfig } from "./config";
import { runPipeline } from "./engine";
import { measureExecution } from "./metrics";

export type { PluginInput };

export const OpenCodeFmt: Plugin = async (_input: PluginInput) => {
	const configDir = getConfigDir();
	const logPath = path.join(configDir, "opencode-fmt.log");

	let config: PluginConfig;
	try {
		config = loadConfig();
		if (config.logging) {
			const bootMsg = `[opencode-fmt] ${new Date().toLocaleString()} | Plugin Started | Config: ${JSON.stringify(config)}\n`;
			await fs
				.appendFile(logPath, bootMsg)
				.catch((err) =>
					console.error("[opencode-fmt] Failed to write boot log:", err),
				);
		}
	} catch (err) {
		const fatalMsg = `[opencode-fmt] ${new Date().toLocaleString()} | FATAL STARTUP ERROR: ${err instanceof Error ? err.message : String(err)}\n`;
		await fs
			.appendFile(logPath, fatalMsg)
			.catch((err) =>
				console.error("[opencode-fmt] Failed to write fatal error log:", err),
			);
		throw err;
	}

	return {
		"experimental.text.complete": async (_hookInput, hookOutput) => {
			const rawText = hookOutput.text || "";
			const { result: processedText, duration } = measureExecution(() =>
				runPipeline(rawText, config),
			);
			hookOutput.text = processedText;
			if (config.logging) {
				try {
					const timestamp = new Date().toLocaleString();
					let logMsg = "";
					if (rawText === processedText) {
						logMsg = `[opencode-fmt] ${timestamp} | Duration: ${duration}ms | Hook triggered | Response: ${JSON.stringify(rawText)}\n`;
					} else {
						logMsg = `[opencode-fmt] ${timestamp} | Duration: ${duration}ms | Hook triggered | Raw: ${JSON.stringify(rawText)} | Cleaned: ${JSON.stringify(processedText)}\n`;
					}
					await fs
						.appendFile(logPath, logMsg)
						.catch((err) =>
							console.error("[opencode-fmt] Failed to write hook log:", err),
						);
				} catch (err) {
					console.error("[opencode-fmt] Logging operation failed:", err);
				}
			}
		},
	} as Hooks;
};

export default OpenCodeFmt;
