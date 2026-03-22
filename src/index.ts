import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Hooks, Plugin, PluginInput } from "@opencode-ai/plugin";
import { loadConfig, type PluginConfig } from "./config";
import { runPipeline } from "./engine";
import { measureExecution } from "./metrics";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLUGIN_DIR = path.join(__dirname, "..");

export type { PluginInput };

export const OpenCodeFmt: Plugin = async (_input: PluginInput) => {
	const logPath = path.join(PLUGIN_DIR, "opencode-fmt.log");

	let config: PluginConfig;
	try {
		config = loadConfig(PLUGIN_DIR);
		if (config.logging) {
			const bootMsg = `[opencode-fmt] ${new Date().toLocaleString()} | Plugin Started | Config: ${JSON.stringify(config)}\n`;
			await fs.appendFile(logPath, bootMsg).catch(() => {});
		}
	} catch (err) {
		const fatalMsg = `[opencode-fmt] ${new Date().toLocaleString()} | FATAL STARTUP ERROR: ${err instanceof Error ? err.message : String(err)}\n`;
		await fs.appendFile(logPath, fatalMsg).catch(() => {});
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

					fs.appendFile(logPath, logMsg).catch(() => {});
				} catch (_) {}
			}
		},
	} as Hooks;
};

export default OpenCodeFmt;
